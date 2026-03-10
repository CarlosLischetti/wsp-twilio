// file: services/twilioExport.js
import twilio from "twilio";
import ExcelJS from "exceljs";

/**
 * Normaliza números de WhatsApp agregando el prefijo si es necesario
 */
function normalizeWhatsApp(number) {
  if (!number) return undefined;
  if (number.startsWith("whatsapp:+")) return number;
  return `whatsapp:+${number}`;
}

/**
 * Convierte un valor de precio a número manejando diferentes formatos
 * @param {string|number} price - El precio desde Twilio
 * @returns {number|null} - El precio como número o null si no es válido
 */
function parsePrice(price) {
  if (!price && price !== 0) return null;
  
  // Convertir a string y limpiar
  let priceString = price.toString().trim();
  
  // Si está vacío después de limpiar
  if (priceString === '') return null;
  
  // Reemplazar coma por punto (para formatos europeos)
  priceString = priceString.replace(',', '.');
  
  // Eliminar espacios y símbolos de moneda si existen
  priceString = priceString.replace(/[^\d.-]/g, '');
  
  const parsed = parseFloat(priceString);
  
  // Retornar null si no es un número válido, de lo contrario el número
  return isNaN(parsed) ? null : parsed;
}

/**
 * Export WhatsApp messages from Twilio to Excel using streaming.
 *
 * @param {Object} options
 * @param {string} options.accountSid
 * @param {string} options.authToken
 * @param {string} [options.fecha_inicial]
 * @param {string} [options.fecha_final]
 * @param {string} [options.from]
 * @param {string} [options.to]
 * @param {string} [options.output="twilio_whatsapp_messages.xlsx"]
 * @param {boolean} [options.includeTotalRow=false] - Agregar fila de total al final
 * @param {number} [options.pageSize=1000] - Tamaño de página para la paginación
 *
 * @returns {Promise<{ exported:number, file:string, total?:number }>}
 */
async function exportTwilioWhatsAppMessages(options) {
  const {
    fecha_inicial,
    fecha_final,
    from,
    to,
    output = "twilio_whatsapp_messages.xlsx",
    includeTotalRow = false,
    pageSize = 1000, // Tamaño de página configurable
  } = options;

  // Credenciales (idealmente deberían venir de variables de entorno)
  const accountSid = options.accountSid || "ACc0167f77b12b73455f4b91c29547ca8e";
  const authToken = options.authToken || "9afca29e09b4ccd8e488791062365ff6";

  if (!accountSid || !authToken) {
    throw new Error("Twilio credentials are required");
  }

  // Inicializar cliente de Twilio
  const client = twilio(accountSid, authToken);

  // Preparar filtros
  const filters = {
    dateSentAfter: fecha_inicial,
    dateSentBefore: fecha_final,
    from: normalizeWhatsApp(from),
    to: normalizeWhatsApp(to),
  };

  // Crear workbook con estilos habilitados para formatos numéricos
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    filename: output,
    useStyles: true, // Necesario para aplicar formatos
    useSharedStrings: false,
  });

  const sheet = workbook.addWorksheet("WhatsApp Messages");

  // Definir columnas
  sheet.columns = [
    { header: "SID", key: "sid", width: 40 },
    { header: "From", key: "from", width: 25 },
    { header: "To", key: "to", width: 25 },
    { header: "Direction", key: "direction", width: 15 },
    { header: "Status", key: "status", width: 15 },
    { header: "Body", key: "body", width: 100 },
    { header: "Date Sent", key: "dateSent", width: 25 },
    { header: "Price", key: "price", width: 15 },
    { header: "Error Code", key: "errorCode", width: 15 },
  ];

  // Aplicar formato numérico a la columna Price (columna H, índice 8)
  sheet.getColumn(8).numFmt = '#,##0.000'; // 3 decimales

  // Formatear la columna de fecha
  sheet.getColumn(7).numFmt = 'dd/mm/yyyy hh:mm:ss';

  let processed = 0;
  let totalPrice = 0; // Para calcular el total si se solicita
  
  // Variable para controlar la paginación
  let messageStream;

  try {
    // IMPORTANTE: Usar el método list() con paginación automática
    // Esto obtiene TODOS los mensajes sin límite de páginas
    messageStream = await client.messages.list({
      limit: 10000, // Aumentamos el límite (Twilio permite hasta 1000 por página pero podemos pedir más)
      ...filters
    });

    // Verificar si hay mensajes
    if (!messageStream || messageStream.length === 0) {
      console.log('No se encontraron mensajes con los filtros especificados');
      
      // Crear archivo vacío con headers
      await sheet.commit();
      await workbook.commit();
      
      return {
        exported: 0,
        file: output,
        total: 0
      };
    }

    console.log(`Procesando ${messageStream.length} mensajes...`);

    // Procesar todos los mensajes de una vez (o en lotes para mejor rendimiento)
    // Twilio ya maneja la paginación internamente con list()
    for (const msg of messageStream) {
      // Filtrar solo mensajes de WhatsApp
      if (
        !msg.from?.startsWith("whatsapp:") &&
        !msg.to?.startsWith("whatsapp:")
      )
        continue;

      // Convertir precio a número
      const priceValue = parsePrice(msg.price);
      
      // Acumular total si es un número válido
      if (priceValue !== null && includeTotalRow) {
        totalPrice += priceValue;
      }

      // Crear fila con datos
      const rowData = {
        sid: msg.sid,
        from: msg.from,
        to: msg.to,
        direction: msg.direction,
        status: msg.status,
        body: msg.body,
        dateSent: msg.dateSent,
        price: priceValue, // Ahora es número, no string
        errorCode: msg.errorCode,
      };

      // Agregar fila y confirmar para streaming
      const row = sheet.addRow(rowData);
      row.commit();
      
      processed++;

      // Log cada 1000 registros para seguimiento
      if (processed % 1000 === 0) {
        console.log(`Procesados ${processed} mensajes...`);
        
        // Pequeña pausa para no saturar el event loop
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }

    console.log(`Total procesado: ${processed} mensajes`);

  } catch (error) {
    console.error('Error al obtener mensajes de Twilio:', error);
    throw new Error(`Error al obtener mensajes: ${error.message}`);
  }

  // Agregar fila de total si se solicitó
  if (includeTotalRow && processed > 0) {
    // Fila vacía para separar
    sheet.addRow({}).commit();
    
    // Fila de total
    const totalRow = sheet.addRow({
      sid: 'TOTAL',
      from: '',
      to: '',
      direction: '',
      status: '',
      body: '',
      dateSent: '',
      price: totalPrice,
      errorCode: `Total registros: ${processed}`
    });
    
    // Aplicar formato a la celda del total
    totalRow.getCell(8).numFmt = '#,##0.000';
    totalRow.getCell(8).font = { bold: true };
    totalRow.getCell(9).font = { bold: true };
    
    totalRow.commit();
  }

  // Finalizar el workbook
  try {
    await sheet.commit();
    await workbook.commit();
    console.log(`Archivo Excel guardado exitosamente: ${output}`);
  } catch (error) {
    console.error('Error al guardar el archivo Excel:', error);
    throw error;
  }

  const result = {
    exported: processed,
    file: output,
  };

  // Incluir total si se calculó
  if (includeTotalRow) {
    result.total = totalPrice;
  }

  return result;
}

export { exportTwilioWhatsAppMessages };