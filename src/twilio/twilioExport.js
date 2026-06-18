// file: services/twilioExport.js
import twilio from "twilio";
import ExcelJS from "exceljs";
import { getMapCliente } from "../global/mapClientes.js";
import {convertirStringADate} from "../../../funciones/fncCnv.js";
import fs from "fs";
import os from "os";
import path from "path";

function normalizeWhatsApp(number) {
  if (!number) return undefined;
  if (number.startsWith("whatsapp:+")) return number;
  return `whatsapp:+${number}`;
}

function extractPhoneNumber(whatsappString) {
  if (!whatsappString) return "";
  return whatsappString.replace(/^whatsapp:\+?/, "");
}

function parsePrice(price) {
  if (!price && price !== 0) return 0.0;

  let priceString = price.toString().trim();
  if (priceString === "") return 0.0;

  priceString = priceString.replace(",", ".");
  priceString = priceString.replace(/[^\d.-]/g, "");

  const parsed = parseFloat(priceString);
  if (isNaN(parsed)) return 0.0;

  return Math.abs(parsed);
}

/**
 * Formatea dateSent de un mensaje en fecha y hora separadas.
 * Centraliza la lógica que antes estaba duplicada en dos lugares.
 */
function formatMsgDateTime(dateSent) {
  if (!dateSent) return { fecha: "", hora: "" };

  const dateObj = new Date(dateSent);
  const fecha = dateObj.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const hora = dateObj.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return { fecha, hora };
}

/**
 * Divide un rango de fechas en fragmentos más pequeños para procesamiento paralelo.
 * FIX: el avance de currentStart era +chunkSize+1, generando un día de gap entre
 * chunks y perdiendo esos mensajes en la exportación.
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

    currentStart.setDate(currentStart.getDate() + chunkSize);
  }

  return ranges;
}

function createTempFile(prefix) {
  return path.join(
    os.tmpdir(),
    `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 11)}.json`,
  );
}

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
  indice = parseFloat(indice);
  if (isNaN(indice)) {
    return { estado: false, error: "Indice debe ser un número válido" };
  }

  if (output === "") {
    if (fecha_inicial) {
      const dateObj = convertirStringADate(fecha_inicial);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      output = `${process.env.CARPETA_ARCHIVOS}/Planillas/${id_cliente}_msg`;

      // TODO: Validar que `from` coincida con el número asignado al cliente antes de usar sufijo
      if (from !== "" && to === "") {
        output += "_sal";
      } else if (from === "" && to !== "") {
        output += "_ent";
      }
      output += `_${year}${month}.xlsx`;
    } else {
      output = `${process.env.CARPETA_ARCHIVOS}/Planillas/${id_cliente}_msg_${Date.now()}.xlsx`;
    }
  }

  if (output && !output.endsWith(".xlsx")) {
    output += ".xlsx";
  }

  const {
    batchSize = 500,
    parallelChunks = 3,
    useParallel = true,
    savePartialOnError = true,
    maxMemoryMB = 500,
    pageSize = 1000,
    compressionLevel = 1,
  } = options;

  const datosCliente = await getMapCliente(id_cliente);
  if (!datosCliente) {
    return {
      estado: false,
      error: `No se encontraron datos del cliente: ${id_cliente}`,
    };
  }

  const accountSid = datosCliente.cl_twl_account_sid;
  const authToken = datosCliente.cl_twl_auth_token;

  // FIX: consistencia de error — retorna objeto en lugar de lanzar excepción
  if (!accountSid || !authToken) {
    return {
      estado: false,
      error: "Credenciales de Twilio no configuradas para el cliente",
    };
  }

  const client = twilio(accountSid, authToken);

  const baseFilters = {
    dateSentAfter: fecha_inicial,
    dateSentBefore: fecha_final,
    from: normalizeWhatsApp(from),
    to: normalizeWhatsApp(to),
  };

  Object.keys(baseFilters).forEach(
    (key) => baseFilters[key] === undefined && delete baseFilters[key],
  );

  fs.mkdirSync(path.dirname(output), { recursive: true });

  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    filename: output,
    useStyles: true,
    useSharedStrings: false,
    compression: compressionLevel,
  });

  const sheet = workbook.addWorksheet("WhatsApp Messages", {
    properties: { defaultRowHeight: 15 },
    pageSetup: { paperSize: 9, orientation: "landscape" },
  });

  sheet.columns = [
    { header: "SID", key: "sid", width: 35 },
    { header: "Fecha", key: "fecha", width: 12 },
    { header: "Hora", key: "hora", width: 10 },
    { header: "De", key: "from", width: 20 },
    { header: "Para", key: "to", width: 20 },
    { header: "Dirección", key: "direction", width: 12 },
    { header: "Estado", key: "status", width: 15 },
    { header: "Mensaje", key: "body", width: 70 },
    { header: "Precio", key: "price", width: 15 },
    { header: "Precio_Rl", key: "priceRl", width: 15 },
    { header: "Código Error", key: "errorCode", width: 12 },
  ];

  sheet.getColumn("fecha").numFmt = "dd/mm/yyyy";
  sheet.getColumn("hora").numFmt = "hh:mm:ss";
  sheet.getColumn("price").numFmt = "#,##0.000";
  sheet.getColumn("priceRl").numFmt = "#,##0.000";

  let processed = 0;
  let totalPrice = 0;
  let totalPages = 0;
  const batchBuffer = [];
  const tempFiles = [];

  const memoryCheck = () => {
    const used = process.memoryUsage().heapUsed / 1024 / 1024;
    if (used > maxMemoryMB) {
      console.log(`⚠️  Memoria alta (${used.toFixed(2)} MB), forzando escritura...`);
      return true;
    }
    return false;
  };

  const flushBatch = async (force = false) => {
    if (batchBuffer.length >= batchSize || (force && batchBuffer.length > 0)) {
      for (const rowData of batchBuffer) {
        // FIX: guardar precio original en variable antes de pisarlo,
        // evitando dependencia frágil en el orden de asignaciones
        const originalPrice = rowData.price || 0;
        const precioAjustado = (originalPrice < 0.005 ? 0.005 : originalPrice) * (indice / 100 + 1);

        rowData.priceRl = parseFloat(originalPrice.toFixed(3));
        rowData.price = parseFloat(precioAjustado.toFixed(3));
        const row = sheet.addRow(rowData);
        row.commit();
      }

      batchBuffer.length = 0;
      await new Promise((resolve) => setImmediate(resolve));
    }
  };

  try {
    if (useParallel && fecha_inicial && fecha_final) {
      const ranges = splitDateRange(fecha_inicial, fecha_final, parallelChunks);

      const rangePromises = ranges.map(async (range, index) => {
        const tempFile = createTempFile(`twilio_range_${index}`);
        tempFiles.push(tempFile);

        const rangeFilters = {
          ...baseFilters,
          dateSentAfter: range.start,
          dateSentBefore: range.end,
        };

        return processRangeWithTempFile(client, rangeFilters, tempFile, pageSize);
      });

      const rangeResults = await Promise.all(rangePromises);

      // FIX: acumular todos los rows antes de escribir y ordenar por fecha ascendente.
      // Sin este sort, el Excel mezclaba rangos en orden no determinístico.
      const allRows = [];
      for (const result of rangeResults) {
        processed += result.count;
        totalPrice += result.totalPrice;
        totalPages += result.pages;

        if (fs.existsSync(result.tempFile)) {
          const fileContent = fs.readFileSync(result.tempFile, "utf8");
          allRows.push(...JSON.parse(fileContent));
          fs.unlinkSync(result.tempFile);
        }
      }

      allRows.sort((a, b) => new Date(a.fechaISO) - new Date(b.fechaISO));

      for (const row of allRows) {
        batchBuffer.push(row);
        if (batchBuffer.length >= batchSize || memoryCheck()) {
          await flushBatch();
        }
      }
    } else {
      // Procesamiento secuencial
      let page = await client.messages.page({
        ...baseFilters,
        pageSize,
        pageNumber: 0,
      });

      while (page && page.instances && page.instances.length > 0) {
        totalPages++;

        for (const msg of page.instances) {
          if (
            !msg.from?.startsWith("whatsapp:") &&
            !msg.to?.startsWith("whatsapp:")
          ) {
            continue;
          }

          const priceValue = parsePrice(msg.price);

          if (includeTotalRow) {
            totalPrice += priceValue;
          }

          const { fecha, hora } = formatMsgDateTime(msg.dateSent);

          const rowData = {
            sid: msg.sid,
            fecha,
            hora,
            from: extractPhoneNumber(msg.from),
            to: extractPhoneNumber(msg.to),
            direction: msg.direction === "inbound" ? "Entrante" : "Saliente",
            status: msg.status,
            body: msg.body?.substring(0, 32767) || "",
            price: priceValue,
            errorCode: msg.errorCode || "",
          };

          batchBuffer.push(rowData);
          processed++;

          if (batchBuffer.length >= batchSize || memoryCheck()) {
            await flushBatch();
          }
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
    }

    await flushBatch(true);
  } catch (error) {
    console.error("❌ ERROR durante la obtención de mensajes:", error);

    if (savePartialOnError) {
      await flushBatch(true);
      sheet.commit();
      await workbook.commit();
    }

    throw error;
  }

  if (includeTotalRow && processed > 0) {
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
      totalRow.getCell("price").numFmt = "#,##0.000";
      totalRow.getCell("price").font = { bold: true };
      totalRow.getCell("body").font = { bold: true };
      totalRow.getCell("sid").font = { bold: true };
      totalRow.commit();
    } catch (error) {
      console.error("Error al agregar fila de total:", error);
    }
  }

  try {
    sheet.commit();
    await workbook.commit();
  } catch (error) {
    console.error("Error al guardar el archivo Excel:", error);
    throw error;
  }

  for (const tempFile of tempFiles) {
    if (fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  }

  // FIX: fileSizeMB calculado una sola vez y reutilizado
  const fileSizeMB = parseFloat(
    (fs.statSync(output).size / (1024 * 1024)).toFixed(2),
  );

  const result = {
    estado: true,
    exported: processed,
    file: output,
    fileSizeMB,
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

  return result;
}

/**
 * Procesa un rango específico y guarda en archivo temporal.
 * Incluye fechaISO en cada row para permitir ordenamiento posterior al merge.
 */
async function processRangeWithTempFile(client, filters, tempFile, pageSize) {
  const rows = [];
  let pageCount = 0;
  let totalPrice = 0;

  try {
    let page = await client.messages.page({
      ...filters,
      pageSize,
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

        const { fecha, hora } = formatMsgDateTime(msg.dateSent);

        rows.push({
          sid: msg.sid,
          fecha,
          hora,
          fechaISO: msg.dateSent ? new Date(msg.dateSent).toISOString() : "",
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

    fs.writeFileSync(tempFile, JSON.stringify(rows));

    return { count: rows.length, totalPrice, pages: pageCount, tempFile };
  } catch (error) {
    console.error("Error en rango paralelo:", error);
    return { count: 0, totalPrice: 0, pages: 0, tempFile };
  }
}

export { exportTwilioWhatsAppMessages };
