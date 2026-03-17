// file: services/twilioExport.js
import twilio from "twilio";
import ExcelJS from "exceljs";
import { getMapCliente } from "../global/mapClientes.js";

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
 */
function parsePrice(price) {
  if (!price && price !== 0) return null;
  
  let priceString = price.toString().trim();
  if (priceString === "") return null;
  
  priceString = priceString.replace(",", ".");
  priceString = priceString.replace(/[^\d.-]/g, "");
  
  const parsed = parseFloat(priceString);
  return isNaN(parsed) ? null : parsed;
}

/**
 * Exporta mensajes de WhatsApp desde Twilio a Excel con paginación automática
 */
async function exportTwilioWhatsAppMessages(
  id_cliente,
  fecha_inicial,
  fecha_final,
  from,
  to,
  indice,
  output = "twilio_whatsapp_messages.xlsx",
  includeTotalRow = false,
  pageSize = 1000
) {
  console.log("=== INICIANDO EXPORTACIÓN ===");
  console.log("Parámetros recibidos:", {
    id_cliente,
    fecha_inicial,
    fecha_final,
    from,
    to,
    indice,
    output,
    includeTotalRow,
    pageSize
  });

  // Validación de índice
  if (!indice || indice === "" || indice === '0') {
    console.log("ERROR: Índice inválido");
    return {
      estado: false,
      error: `Debe enviar el Indice`,
    };
  }
  console.log("✓ Validación de índice OK");

  // Obtener datos del cliente
  console.log("Obteniendo datos del cliente...");
  const datosCliente = await getMapCliente(id_cliente);
  if (!datosCliente) {
    console.log("ERROR: Cliente no encontrado");
    return {
      estado: false,
      error: `No se encontraron datos del cliente: ${id_cliente}`,
    };
  }
  console.log("✓ Datos del cliente obtenidos");

  const accountSid = datosCliente.cl_twl_account_sid;
  const authToken = datosCliente.cl_twl_auth_token;

  if (!accountSid || !authToken) {
    console.log("ERROR: Credenciales Twilio faltantes");
    throw new Error("Twilio credentials are required");
  }
  console.log("✓ Credenciales Twilio OK");

  // Inicializar cliente de Twilio
  console.log("Inicializando cliente Twilio...");
  const client = twilio(accountSid, authToken);
  console.log("✓ Cliente Twilio inicializado");

  // Preparar filtros
  const filters = {
    dateSentAfter: fecha_inicial,
    dateSentBefore: fecha_final,
    from: normalizeWhatsApp(from),
    to: normalizeWhatsApp(to),
  };
  
  // Limpiar filtros undefined
  Object.keys(filters).forEach(key => 
    filters[key] === undefined && delete filters[key]
  );
  console.log("Filtros aplicados:", filters);

  // Configurar Excel
  console.log("Configurando archivo Excel...");
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    filename: output,
    useStyles: true,
    useSharedStrings: false,
  });

  const sheet = workbook.addWorksheet("WhatsApp Messages");
  
  sheet.columns = [
    { header: "SID", key: "sid", width: 35 },
    { header: "Fecha Envío", key: "dateSent", width: 20 },
    { header: "De", key: "from", width: 25 },
    { header: "Para", key: "to", width: 25 },
    { header: "Dirección", key: "direction", width: 12 },
    { header: "Estado", key: "status", width: 15 },
    { header: "Mensaje", key: "body", width: 70 },
    { header: "Precio", key: "price", width: 15 },
    { header: "Código Error", key: "errorCode", width: 12 },
  ];

  sheet.getColumn("price").numFmt = "#,##0.000";
  sheet.getColumn("dateSent").numFmt = "dd/mm/yyyy hh:mm:ss";
  console.log("✓ Excel configurado");

  let processed = 0;
  let totalPrice = 0;
  let pageCount = 0;

  console.log("Iniciando obtención de mensajes de Twilio...");

  try {
    // Obtener primera página
    console.log("Obteniendo primera página...");
    let page = await client.messages.page({
      ...filters,
      pageSize: pageSize,
      pageNumber: 0
    });
    
    console.log(`Primera página obtenida. Mensajes en esta página: ${page.instances.length}`);
    
    // Mientras haya mensajes en la página actual
    while (page && page.instances && page.instances.length > 0) {
      pageCount++;
      console.log(`\n=== Procesando página ${pageCount} ===`);
      console.log(`${page.instances.length} mensajes en esta página`);
      
      // Procesar mensajes de la página actual
      let pageProcessed = 0;
      for (const msg of page.instances) {
        // Verificar si es mensaje de WhatsApp
        if (!msg.from?.startsWith("whatsapp:") && !msg.to?.startsWith("whatsapp:")) {
          continue;
        }

        const priceValue = parsePrice(msg.price);
        
        if (priceValue !== null && includeTotalRow) {
          totalPrice += priceValue;
        }

        const rowData = {
          sid: msg.sid,
          dateSent: msg.dateSent,
          from: msg.from,
          to: msg.to,
          direction: msg.direction === 'inbound' ? 'Entrante' : 'Saliente',
          status: msg.status,
          body: msg.body?.substring(0, 32767) || '',
          price: priceValue,
          errorCode: msg.errorCode || '',
        };

        const row = sheet.addRow(rowData);
        row.commit();
        processed++;
        pageProcessed++;

        if (processed % 100 === 0) {
          console.log(`✓ Procesados ${processed} mensajes totales...`);
        }
      }

      console.log(`Página ${pageCount} completada: ${pageProcessed} mensajes procesados`);
      console.log(`Total acumulado: ${processed} mensajes`);

      // Intentar obtener la siguiente página
      console.log(`Verificando si hay siguiente página...`);
      
      try {
        // En la versión actual de Twilio, nextPage() devuelve la siguiente página o null
        const nextPage = await page.nextPage();
        
        if (nextPage && nextPage.instances && nextPage.instances.length > 0) {
          console.log(`✓ Siguiente página encontrada`);
          page = nextPage;
        } else {
          console.log(`No hay más páginas disponibles`);
          break;
        }
      } catch (nextPageError) {
        // Si hay error al obtener siguiente página, asumimos que no hay más
        console.log(`No hay más páginas disponibles (${nextPageError.message})`);
        break;
      }
    }

    console.log(`\n=== PROCESAMIENTO COMPLETADO ===`);
    console.log(`Total páginas: ${pageCount}`);
    console.log(`Total mensajes: ${processed}`);

  } catch (error) {
    console.error("ERROR durante la obtención de mensajes:", error);
    console.error("Stack trace:", error.stack);
    
    // Intentar guardar lo procesado hasta ahora
    try {
      console.log("Intentando guardar archivo parcial...");
      await sheet.commit();
      await workbook.commit();
      console.log("Archivo parcial guardado");
    } catch (commitError) {
      console.error("Error al guardar archivo parcial:", commitError);
    }
    
    throw new Error(`Error en exportación: ${error.message}`);
  }

  // Agregar fila de total si se solicitó
  if (includeTotalRow && processed > 0) {
    console.log("Agregando fila de total...");
    try {
      sheet.addRow({}).commit();
      
      const totalRow = sheet.addRow({
        sid: "TOTAL",
        body: `Total registros: ${processed}`,
        price: totalPrice,
      });

      totalRow.getCell("price").numFmt = "#,##0.000";
      totalRow.getCell("price").font = { bold: true };
      totalRow.getCell("body").font = { bold: true };
      totalRow.commit();
      console.log("✓ Fila de total agregada");
    } catch (error) {
      console.error("Error al agregar fila de total:", error);
    }
  }

  // Finalizar workbook
  console.log("Guardando archivo Excel...");
  try {
    await sheet.commit();
    await workbook.commit();
    console.log(`✓ Archivo Excel guardado exitosamente: ${output}`);
  } catch (error) {
    console.error("Error al guardar el archivo Excel:", error);
    throw error;
  }

  const result = {
    estado: true,
    exported: processed,
    file: output,
    filters: filters,
    paginas: pageCount
  };

  if (includeTotalRow) {
    result.total = totalPrice;
  }

  console.log("=== EXPORTACIÓN COMPLETADA ===");
  console.log("Resultado:", result);
  
  return result;
}

export { exportTwilioWhatsAppMessages };
export { exportTwilioWhatsAppMessages };