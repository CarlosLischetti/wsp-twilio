// file: services/twilioExport.js
import twilio from "twilio";
import ExcelJS from "exceljs";
import { getMapCliente } from "../global/mapClientes.js";
import fs from 'fs';
import os from 'os';
import path from 'path';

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
 * Divide un rango de fechas en fragmentos más pequeños para procesamiento paralelo
 */
function splitDateRange(startDate, endDate, chunks) {
  if (!startDate || !endDate) return [{ start: startDate, end: endDate }];
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  const chunkSize = Math.ceil(totalDays / chunks);
  
  const ranges = [];
  let currentStart = new Date(start);
  
  while (currentStart < end) {
    let currentEnd = new Date(currentStart);
    currentEnd.setDate(currentEnd.getDate() + chunkSize);
    
    if (currentEnd > end) currentEnd = new Date(end);
    
    ranges.push({
      start: currentStart.toISOString().split('T')[0],
      end: currentEnd.toISOString().split('T')[0]
    });
    
    currentStart.setDate(currentStart.getDate() + chunkSize + 1);
  }
  
  return ranges;
}

/**
 * Crea un archivo temporal para almacenar resultados intermedios
 */
function createTempFile(prefix) {
  return path.join(os.tmpdir(), `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.json`);
}

/**
 * Versión ultra-optimizada para exportar mensajes de WhatsApp desde Twilio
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
  options = {}
) {
  console.log("=".repeat(60));
  console.log("EXPORTACIÓN OPTIMIZADA - VERSIÓN ULTRA");
  console.log("=".repeat(60));
  
  // Opciones de optimización
  const {
    batchSize = 500,                // Tamaño de lote para escritura en Excel
    parallelChunks = 3,              // Fragmentos paralelos (ajustar según capacidad)
    useParallel = true,               // Activar/desactivar procesamiento paralelo
    savePartialOnError = true,        // Guardar progreso en caso de error
    maxMemoryMB = 500,                // Límite de memoria aproximado
    pageSize = 1000,                  // Tamaño de página de Twilio
    compressionLevel = 1,             // Nivel de compresión Excel (0-9)
    fields = ['all'],                 // Campos a exportar (['all'] o lista específica)
  } = options;

  console.log("Configuración de optimización:", {
    batchSize,
    parallelChunks,
    useParallel,
    maxMemoryMB,
    pageSize
  });

  // Validación de índice
  if (!indice || indice === "" || indice === '0') {
    return { estado: false, error: `Debe enviar el Indice` };
  }

  // Obtener datos del cliente
  const datosCliente = await getMapCliente(id_cliente);
  if (!datosCliente) {
    return { estado: false, error: `No se encontraron datos del cliente: ${id_cliente}` };
  }

  const accountSid = datosCliente.cl_twl_account_sid;
  const authToken = datosCliente.cl_twl_auth_token;

  if (!accountSid || !authToken) {
    throw new Error("Twilio credentials are required");
  }

  // Inicializar cliente de Twilio
  const client = twilio(accountSid, authToken);

  // Preparar filtros base
  const baseFilters = {
    dateSentAfter: fecha_inicial,
    dateSentBefore: fecha_final,
    from: normalizeWhatsApp(from),
    to: normalizeWhatsApp(to),
  };
  
  Object.keys(baseFilters).forEach(key => 
    baseFilters[key] === undefined && delete baseFilters[key]
  );

  console.log("Filtros base:", baseFilters);

  // Configurar Excel con opciones de rendimiento
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    filename: output,
    useStyles: true,
    useSharedStrings: false,
    compression: compressionLevel,
  });

  const sheet = workbook.addWorksheet("WhatsApp Messages", {
    properties: {
      defaultRowHeight: 15,
    },
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
    }
  });
  
  // Definir columnas según campos seleccionados
  const allColumns = [
    { header: "SID", key: "sid", width: 35 },
    { header: "Fecha Envío", key: "dateSent", width: 20 },
    { header: "De", key: "from", width: 25 },
    { header: "Para", key: "to", width: 25 },
    { header: "Dirección", key: "direction", width: 12 },
    { header: "Estado", key: "status", width: 15 },
    { header: "Mensaje", key: "body", width: 70 },
    { header: "Precio", key: "price", width: 15 },
    { header: "Código Error", key: "errorCode", width: 12 },
    { header: "Segmentos", key: "numSegments", width: 10 },
    { header: "Costo Real", key: "priceUnit", width: 10 },
  ];

  // Filtrar columnas si se especificó
  sheet.columns = fields[0] === 'all' 
    ? allColumns 
    : allColumns.filter(col => fields.includes(col.key));

  // Aplicar formatos solo a columnas existentes
  if (sheet.getColumn('price')) sheet.getColumn('price').numFmt = "#,##0.000";
  if (sheet.getColumn('dateSent')) sheet.getColumn('dateSent').numFmt = "dd/mm/yyyy hh:mm:ss";
  if (sheet.getColumn('numSegments')) sheet.getColumn('numSegments').numFmt = "0";

  let processed = 0;
  let totalPrice = 0;
  let totalPages = 0;
  const batchBuffer = [];
  const tempFiles = [];
  
  // Monitoreo de memoria
  const memoryCheck = () => {
    const used = process.memoryUsage().heapUsed / 1024 / 1024;
    if (used > maxMemoryMB) {
      console.log(`⚠️  Memoria alta (${used.toFixed(2)} MB), forzando escritura...`);
      return true;
    }
    return false;
  };

  // Función para escribir lote en Excel
  const flushBatch = async (force = false) => {
    if (batchBuffer.length >= batchSize || (force && batchBuffer.length > 0)) {
      console.log(`Escribiendo lote de ${batchBuffer.length} registros...`);
      
      for (const rowData of batchBuffer) {
        const row = sheet.addRow(rowData);
        row.commit();
      }
      
      batchBuffer.length = 0; // Vaciar array manteniendo referencia
      
      // Pequeña pausa para liberar event loop
      await new Promise(resolve => setImmediate(resolve));
    }
  };

  try {
    // ESTRATEGIA 1: División por rangos de fechas (procesamiento paralelo)
    if (useParallel && fecha_inicial && fecha_final) {
      console.log("\n📊 Usando procesamiento paralelo por rangos de fechas");
      
      const ranges = splitDateRange(fecha_inicial, fecha_final, parallelChunks);
      console.log(`Dividido en ${ranges.length} rangos para procesamiento paralelo`);
      
      // Crear archivos temporales para cada rango
      const rangePromises = ranges.map(async (range, index) => {
        const tempFile = createTempFile(`twilio_range_${index}`);
        tempFiles.push(tempFile);
        
        console.log(`Rango ${index + 1}: ${range.start} a ${range.end}`);
        
        const rangeFilters = {
          ...baseFilters,
          dateSentAfter: range.start,
          dateSentBefore: range.end,
        };
        
        return processRangeWithTempFile(client, rangeFilters, tempFile, pageSize);
      });
      
      // Esperar a que todos los rangos terminen
      const rangeResults = await Promise.all(rangePromises);
      
      // Combinar resultados
      for (const result of rangeResults) {
        processed += result.count;
        totalPrice += result.totalPrice;
        totalPages += result.pages;
        
        // Leer archivo temporal y agregar al buffer
        if (fs.existsSync(result.tempFile)) {
          const fileContent = fs.readFileSync(result.tempFile, 'utf8');
          const rows = JSON.parse(fileContent);
          
          for (const row of rows) {
            batchBuffer.push(row);
            if (batchBuffer.length >= batchSize || memoryCheck()) {
              await flushBatch();
            }
          }
          
          // Limpiar archivo temporal
          fs.unlinkSync(result.tempFile);
        }
      }
      
    } else {
      // ESTRATEGIA 2: Procesamiento secuencial optimizado
      console.log("\n🔄 Usando procesamiento secuencial optimizado");
      
      let page = await client.messages.page({
        ...baseFilters,
        pageSize: pageSize,
        pageNumber: 0
      });
      
      while (page && page.instances && page.instances.length > 0) {
        totalPages++;
        console.log(`Página ${totalPages} - ${page.instances.length} mensajes`);
        
        // Procesar mensajes de la página actual
        let pageProcessed = 0;
        for (const msg of page.instances) {
          if (!msg.from?.startsWith("whatsapp:") && !msg.to?.startsWith("whatsapp:")) {
            continue;
          }

          const priceValue = parsePrice(msg.price);
          
          if (priceValue !== null && includeTotalRow) {
            totalPrice += priceValue;
          }

          // Construir objeto solo con campos necesarios
          const rowData = {};
          if (fields[0] === 'all' || fields.includes('sid')) rowData.sid = msg.sid;
          if (fields[0] === 'all' || fields.includes('dateSent')) rowData.dateSent = msg.dateSent;
          if (fields[0] === 'all' || fields.includes('from')) rowData.from = msg.from;
          if (fields[0] === 'all' || fields.includes('to')) rowData.to = msg.to;
          if (fields[0] === 'all' || fields.includes('direction')) {
            rowData.direction = msg.direction === 'inbound' ? 'Entrante' : 'Saliente';
          }
          if (fields[0] === 'all' || fields.includes('status')) rowData.status = msg.status;
          if (fields[0] === 'all' || fields.includes('body')) {
            rowData.body = msg.body?.substring(0, 32767) || '';
          }
          if (fields[0] === 'all' || fields.includes('price')) rowData.price = priceValue;
          if (fields[0] === 'all' || fields.includes('errorCode')) rowData.errorCode = msg.errorCode || '';
          if (fields[0] === 'all' || fields.includes('numSegments')) {
            rowData.numSegments = parseInt(msg.numSegments) || 1;
          }
          if (fields[0] === 'all' || fields.includes('priceUnit')) rowData.priceUnit = msg.priceUnit;

          batchBuffer.push(rowData);
          processed++;
          pageProcessed++;

          // Flush si es necesario
          if (batchBuffer.length >= batchSize || memoryCheck()) {
            await flushBatch();
          }

          if (processed % 1000 === 0) {
            console.log(`✓ Procesados ${processed} mensajes (Memoria: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB)`);
          }
        }

        console.log(`Página ${totalPages} completada: +${pageProcessed} mensajes`);

        // Siguiente página
        try {
          const nextPage = await page.nextPage();
          page = nextPage && nextPage.instances && nextPage.instances.length > 0 ? nextPage : null;
        } catch {
          page = null;
        }
      }
    }

    // Flush final
    await flushBatch(true);
    
    console.log(`\n✅ Procesamiento completado:`);
    console.log(`   - Total mensajes: ${processed}`);
    console.log(`   - Total páginas: ${totalPages}`);
    console.log(`   - Memoria final: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`);

  } catch (error) {
    console.error("❌ ERROR durante la obtención de mensajes:", error);
    
    if (savePartialOnError) {
      console.log("Intentando guardar archivo parcial...");
      await flushBatch(true);
      await sheet.commit();
      await workbook.commit();
      console.log(`Archivo parcial guardado: ${output}`);
    }
    
    throw error;
  }

  // Agregar fila de total si se solicitó
  if (includeTotalRow && processed > 0) {
    console.log("\n💰 Agregando fila de total...");
    try {
      sheet.addRow({}).commit();
      
      const totalRowData = { sid: "TOTAL" };
      if (sheet.getColumn('body')) totalRowData.body = `Total registros: ${processed}`;
      if (sheet.getColumn('price')) totalRowData.price = totalPrice;
      if (sheet.getColumn('numSegments')) totalRowData.numSegments = '';
      if (sheet.getColumn('errorCode')) totalRowData.errorCode = '';
      
      const totalRow = sheet.addRow(totalRowData);
      
      if (sheet.getColumn('price')) {
        totalRow.getCell('price').numFmt = "#,##0.000";
        totalRow.getCell('price').font = { bold: true };
      }
      if (sheet.getColumn('body')) {
        totalRow.getCell('body').font = { bold: true };
      }
      
      totalRow.commit();
    } catch (error) {
      console.error("Error al agregar fila de total:", error);
    }
  }

  // Finalizar workbook
  console.log("\n💾 Guardando archivo Excel...");
  try {
    await sheet.commit();
    await workbook.commit();
    
    // Obtener tamaño del archivo
    const stats = fs.statSync(output);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    
    console.log(`✅ Archivo guardado: ${output}`);
    console.log(`   - Tamaño: ${fileSizeMB} MB`);
    console.log(`   - Registros: ${processed}`);
  } catch (error) {
    console.error("Error al guardar el archivo Excel:", error);
    throw error;
  }

  // Limpiar archivos temporales
  for (const tempFile of tempFiles) {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }

  const result = {
    estado: true,
    exported: processed,
    file: output,
    fileSizeMB: parseFloat((fs.statSync(output).size / (1024 * 1024)).toFixed(2)),
    pages: totalPages,
    memoryUsedMB: parseFloat((process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)),
    optimizations: {
      batchSize,
      parallelChunks: useParallel ? parallelChunks : 1,
      pageSize
    }
  };

  if (includeTotalRow) {
    result.total = totalPrice;
  }

  console.log("\n" + "=".repeat(60));
  console.log("EXPORTACIÓN COMPLETADA");
  console.log("=".repeat(60));
  console.log(result);
  
  return result;
}

/**
 * Procesa un rango específico y guarda en archivo temporal
 */
async function processRangeWithTempFile(client, filters, tempFile, pageSize) {
  const rows = [];
  let pageCount = 0;
  let totalPrice = 0;
  
  try {
    let page = await client.messages.page({
      ...filters,
      pageSize: pageSize,
      pageNumber: 0
    });
    
    while (page && page.instances && page.instances.length > 0) {
      pageCount++;
      
      for (const msg of page.instances) {
        if (!msg.from?.startsWith("whatsapp:") && !msg.to?.startsWith("whatsapp:")) {
          continue;
        }

        const priceValue = parsePrice(msg.price);
        if (priceValue !== null) {
          totalPrice += priceValue;
        }

        rows.push({
          sid: msg.sid,
          dateSent: msg.dateSent,
          from: msg.from,
          to: msg.to,
          direction: msg.direction === 'inbound' ? 'Entrante' : 'Saliente',
          status: msg.status,
          body: msg.body?.substring(0, 32767) || '',
          price: priceValue,
          errorCode: msg.errorCode || '',
          numSegments: parseInt(msg.numSegments) || 1,
          priceUnit: msg.priceUnit,
        });
      }
      
      try {
        const nextPage = await page.nextPage();
        page = nextPage && nextPage.instances && nextPage.instances.length > 0 ? nextPage : null;
      } catch {
        page = null;
      }
    }
    
    // Guardar en archivo temporal
    fs.writeFileSync(tempFile, JSON.stringify(rows));
    
    return {
      count: rows.length,
      totalPrice,
      pages: pageCount,
      tempFile
    };
    
  } catch (error) {
    console.error(`Error en rango paralelo:`, error);
    return { count: 0, totalPrice: 0, pages: 0, tempFile };
  }
}

export { exportTwilioWhatsAppMessages };