// file: services/twilioExport.js
import twilio from "twilio";
import ExcelJS from "exceljs";
import { getMapCliente } from "../global/mapClientes.js";
import {convertirStringADate} from "../../../funciones/fncCnv.js";
import fs from "fs";
import os from "os";
import path from "path";

/**
 * Normaliza números de WhatsApp agregando el prefijo si es necesario
 */
function normalizeWhatsApp(number) {
  if (!number) return undefined;
  if (number.startsWith("whatsapp:+")) return number;
  return `whatsapp:+${number}`;
}

/**
 * Extrae solo el número de teléfono sin el prefijo "whatsapp:+"
 */
function extractPhoneNumber(whatsappString) {
  if (!whatsappString) return "";
  // Elimina "whatsapp:+" o "whatsapp:" y deja solo el número
  return whatsappString.replace(/^whatsapp:\+?/, "");
}

/**
 * Convierte un valor de precio a número manejando diferentes formatos
 * y retorna valor absoluto con 3 decimales
 */
function parsePrice(price) {
  if (!price && price !== 0) return 0.0;

  let priceString = price.toString().trim();
  if (priceString === "") return 0.0;

  // Reemplazar coma por punto (para formatos europeos)
  priceString = priceString.replace(",", ".");

  // Eliminar espacios y símbolos de moneda si existen
  priceString = priceString.replace(/[^\d.-]/g, "");

  const parsed = parseFloat(priceString);

  // Si no es un número válido, retornar 0.000

  if (isNaN(parsed)) return 0.0;

  // Retornar valor absoluto con 3 decimales
  return Math.abs(parsed);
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
      start: currentStart.toISOString().split("T")[0],
      end: currentEnd.toISOString().split("T")[0],
    });

    currentStart.setDate(currentStart.getDate() + chunkSize + 1);
  }

  return ranges;
}

/**
 * Crea un archivo temporal para almacenar resultados intermedios
 */
function createTempFile(prefix) {
  return path.join(
    os.tmpdir(),
    `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.json`,
  );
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
  options = {},
) {
  /* 
  console.log("=".repeat(60));
  console.log("EXPORTACIÓN OPTIMIZADA - VERSIÓN ULTRA");
  console.log("=".repeat(60)); */

  // convierto indice a un valor numerico con 2 decimales
  indice = parseFloat(indice);
  if (isNaN(indice)) {
    return { estado: false, error: `Indice debe ser un número válido` };
  }

  if (output === "") {
    if (fecha_inicial) {
      const dateObj = convertirStringADate(fecha_inicial);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      output = `${process.env.CARPETA_ARCHIVOS}/Planillas/${id_cliente}_msg`;
      
      
      


      /* 
      const dateObj = new Date(fecha_inicial);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth()).padStart(2, "0");
      output = `${process.env.CARPETA_ARCHIVOS}/Planillas/${id_cliente}_msg`; */
      
      
      
      
      
      
      // Esto solamente vale si el nro de from es el mismo asignado al cliente, AGREGARLO !!!






      if (from != '' && to == '') {
        output += `_sal`;
      } else if (from == '' && to != '') {
        output += `_ent`;
      }
      output += `_${year}${month}.xlsx`;
    } else {
      output = `${process.env.CARPETA_ARCHIVOS}/Planillas/${id_cliente}_msg_${Date.now()}.xlsx`;
    }
  }

  if (output && !output.endsWith(".xlsx")) {
    output += ".xlsx";
  }

  // Opciones de optimización
  const {
    batchSize = 500, // Tamaño de lote para escritura en Excel
    parallelChunks = 3, // Fragmentos paralelos (ajustar según capacidad)
    useParallel = true, // Activar/desactivar procesamiento paralelo
    savePartialOnError = true, // Guardar progreso en caso de error
    maxMemoryMB = 500, // Límite de memoria aproximado
    pageSize = 1000, // Tamaño de página de Twilio
    compressionLevel = 1, // Nivel de compresión Excel (0-9)
  } = options;

  /* 
  console.log("Configuración de optimización:", {
    batchSize,
    parallelChunks,
    useParallel,
    maxMemoryMB,
    pageSize
  }); */

  // Validación de índice
  if (!indice || indice === "" || indice === "0") {
    return { estado: false, error: `Debe enviar el Indice` };
  }

  // Obtener datos del cliente
  const datosCliente = await getMapCliente(id_cliente);
  if (!datosCliente) {
    return {
      estado: false,
      error: `No se encontraron datos del cliente: ${id_cliente}`,
    };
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

  Object.keys(baseFilters).forEach(
    (key) => baseFilters[key] === undefined && delete baseFilters[key],
  );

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
      orientation: "landscape",
    },
  });

  // Definir columnas según los requerimientos:
  // - Fecha y hora separadas
  // - Sin "Segmentos" ni "Costo Real"
  sheet.columns = [
    { header: "SID", key: "sid", width: 35 },
    { header: "Fecha", key: "fecha", width: 12 }, // DD/MM/AAAA
    { header: "Hora", key: "hora", width: 10 }, // HH:MM:SS
    { header: "De", key: "from", width: 20 }, // Solo número
    { header: "Para", key: "to", width: 20 }, // Solo número
    { header: "Dirección", key: "direction", width: 12 },
    { header: "Estado", key: "status", width: 15 },
    { header: "Mensaje", key: "body", width: 70 },
    { header: "Precio", key: "price", width: 15 }, // Formato numérico con 3 decimales
    { header: "Precio_Rl", key: "priceRl", width: 15 }, // Formato numérico con 3 decimales
    { header: "Código Error", key: "errorCode", width: 12 },
  ];

  // Aplicar formato de fecha a la columna Fecha
  sheet.getColumn("fecha").numFmt = "dd/mm/yyyy";

  // Aplicar formato de hora a la columna Hora
  sheet.getColumn("hora").numFmt = "hh:mm:ss";

  // Aplicar formato numérico con 3 decimales a la columna Precio
  sheet.getColumn("price").numFmt = "#,##0.000";
  sheet.getColumn("priceRl").numFmt = "#,##0.000";

  let processed = 0;
  let totalPrice = 0;
  let totalPages = 0;
  const batchBuffer = [];
  const tempFiles = [];

  // Monitoreo de memoria
  const memoryCheck = () => {
    const used = process.memoryUsage().heapUsed / 1024 / 1024;
    if (used > maxMemoryMB) {
      console.log(
        `⚠️  Memoria alta (${used.toFixed(2)} MB), forzando escritura...`,
      );
      return true;
    }
    return false;
  };

  // Función para escribir lote en Excel
  const flushBatch = async (force = false) => {
    if (batchBuffer.length >= batchSize || (force && batchBuffer.length > 0)) {
      /* 
      console.log(`Escribiendo lote de ${batchBuffer.length} registros...`); */

      for (const rowData of batchBuffer) {
        let precio = rowData.price || 0;
        if (precio < 0.005) {
          precio = 0.005;
        }

        precio = precio * (indice / 100 + 1);
        rowData.priceRl = parseFloat(rowData.price.toFixed(3));
        rowData.price = parseFloat(precio.toFixed(3)); // Asegurar formato numérico con 3 decimales
        const row = sheet.addRow(rowData);
        row.commit();
      }

      batchBuffer.length = 0; // Vaciar array manteniendo referencia

      // Pequeña pausa para liberar event loop
      await new Promise((resolve) => setImmediate(resolve));
    }
  };

  try {
    // ESTRATEGIA 1: División por rangos de fechas (procesamiento paralelo)
    if (useParallel && fecha_inicial && fecha_final) {
      /* outputFile
        console.log("\n📊 Usando procesamiento paralelo por rangos de fechas"); */

      const ranges = splitDateRange(fecha_inicial, fecha_final, parallelChunks);
      /* 
        console.log(`Dividido en ${ranges.length} rangos para procesamiento paralelo`); */

      // Crear archivos temporales para cada rango
      const rangePromises = ranges.map(async (range, index) => {
        const tempFile = createTempFile(`twilio_range_${index}`);
        tempFiles.push(tempFile);

        /* 
          console.log(`Rango ${index + 1}: ${range.start} a ${range.end}`); */

        const rangeFilters = {
          ...baseFilters,
          dateSentAfter: range.start,
          dateSentBefore: range.end,
        };

        return processRangeWithTempFile(
          client,
          rangeFilters,
          tempFile,
          pageSize,
        );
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
          const fileContent = fs.readFileSync(result.tempFile, "utf8");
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
        pageNumber: 0,
      });

      while (page && page.instances && page.instances.length > 0) {
        totalPages++;
        console.log(`Página ${totalPages} - ${page.instances.length} mensajes`);

        // Procesar mensajes de la página actual
        let pageProcessed = 0;
        for (const msg of page.instances) {
          if (
            !msg.from?.startsWith("whatsapp:") &&
            !msg.to?.startsWith("whatsapp:")
          ) {
            continue;
          }

          const priceValue = parsePrice(msg.price);

          if (includeTotalRow) {
            totalPrice += priceValue; // parsePrice ya retorna valor absoluto
          }

          // Separar fecha y hora
          let fecha = "";
          let hora = "";
          if (msg.dateSent) {
            const dateObj = new Date(msg.dateSent);
            fecha = dateObj
              .toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })
              .replace(/\//g, "/");

            hora = dateObj.toLocaleTimeString("es-ES", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: false,
            });
          }

          // Construir objeto con las columnas requeridas
          const rowData = {
            sid: msg.sid,
            fecha: fecha,
            hora: hora,
            from: extractPhoneNumber(msg.from),
            to: extractPhoneNumber(msg.to),
            direction: msg.direction === "inbound" ? "Entrante" : "Saliente",
            status: msg.status,
            body: msg.body?.substring(0, 32767) || "",
            price: priceValue, // Ya es número con 3 decimales y valor absoluto
            errorCode: msg.errorCode || "",
          };

          batchBuffer.push(rowData);
          processed++;
          pageProcessed++;

          // Flush si es necesario
          if (batchBuffer.length >= batchSize || memoryCheck()) {
            await flushBatch();
          }

          if (processed % 1000 === 0) {
            console.log(
              `✓ Procesados ${processed} mensajes (Memoria: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB)`,
            );
          }
        }

        console.log(
          `Página ${totalPages} completada: +${pageProcessed} mensajes`,
        );

        // Siguiente página
        try {
          const nextPage = await page.nextPage();
          page =
            nextPage && nextPage.instances && nextPage.instances.length > 0
              ? nextPage
              : null;
        } catch {
          page = null;
        }
      }
    }

    // Flush final
    await flushBatch(true);

    /* 
      console.log(`\n✅ Procesamiento completado:`);
      console.log(`   - Total mensajes: ${processed}`);
      console.log(`   - Total páginas: ${totalPages}`);
      console.log(`   - Memoria final: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`); */
  } catch (error) {
    console.error("❌ ERROR durante la obtención de mensajes:", error);

    if (savePartialOnError) {
      console.log("Intentando guardar archivo parcial...");
      await flushBatch(true);
      sheet.commit();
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

      const totalRowData = {
        sid: "TOTAL",
        body: `Total registros: ${processed}`,
        price: totalPrice,
        fecha: "",
        hora: "",
        from: "",
        to: "",
        direction: "",
        status: "",
        errorCode: "",
      };

      const totalRow = sheet.addRow(totalRowData);

      // Aplicar formato negrita a las celdas relevantes
      totalRow.getCell("price").numFmt = "#,##0.000";
      totalRow.getCell("price").font = { bold: true };
      totalRow.getCell("body").font = { bold: true };
      totalRow.getCell("sid").font = { bold: true };

      totalRow.commit();
    } catch (error) {
      console.error("Error al agregar fila de total:", error);
    }
  }

  // Finalizar workbook
  /* 
    console.log("\n💾 Guardando archivo Excel..."); */
  try {
    sheet.commit();
    await workbook.commit();

    // Obtener tamaño del archivo
    const stats = fs.statSync(output);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    /* 
      console.log(`✅ Archivo guardado: ${output}`);
      console.log(`   - Tamaño: ${fileSizeMB} MB`);
      console.log(`   - Registros: ${processed}`); */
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
    fileSizeMB: parseFloat(
      (fs.statSync(output).size / (1024 * 1024)).toFixed(2),
    ),
    pages: totalPages,
    memoryUsedMB: parseFloat(
      (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
    ),
    optimizations: {
      batchSize,
      parallelChunks: useParallel ? parallelChunks : 1,
      pageSize,
    },
  };

  if (includeTotalRow) {
    result.total = totalPrice;
  }

  /* 
    console.log("\n" + "=".repeat(60));
    console.log("EXPORTACIÓN COMPLETADA");
    console.log("=".repeat(60));
    console.log(result); */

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
      pageNumber: 0,
    });

    while (page && page.instances && page.instances.length > 0) {
      pageCount++;

      for (const msg of page.instances) {
        if (
          !msg.from?.startsWith("whatsapp:") &&
          !msg.to?.startsWith("whatsapp:")
        ) {
          continue;
        }

        const priceValue = parsePrice(msg.price);

        totalPrice += priceValue;

        // Separar fecha y hora
        let fecha = "";
        let hora = "";
        if (msg.dateSent) {
          const dateObj = new Date(msg.dateSent);
          fecha = dateObj
            .toLocaleDateString("es-ES", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })
            .replace(/\//g, "/");

          hora = dateObj.toLocaleTimeString("es-ES", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          });
        }

        rows.push({
          sid: msg.sid,
          fecha: fecha,
          hora: hora,
          from: extractPhoneNumber(msg.from),
          to: extractPhoneNumber(msg.to),
          direction: msg.direction === "inbound" ? "Entrante" : "Saliente",
          status: msg.status,
          body: msg.body?.substring(0, 32767) || "",
          price: priceValue,
          errorCode: msg.errorCode || "",
        });
      }

      try {
        const nextPage = await page.nextPage();
        page =
          nextPage && nextPage.instances && nextPage.instances.length > 0
            ? nextPage
            : null;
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
      tempFile,
    };
  } catch (error) {
    console.error(`Error en rango paralelo:`, error);
    return { count: 0, totalPrice: 0, pages: 0, tempFile };
  }
}

export { exportTwilioWhatsAppMessages };
