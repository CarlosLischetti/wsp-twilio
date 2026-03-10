// file: services/twilioExport.js
import pkg2 from "twilio";
const { twilio } = pkg2;

import pkg from "exceljs";
const { ExcelJS } = pkg;

function normalizeWhatsApp(number) {
  if (!number) return undefined;
  if (number.startsWith("whatsapp:")) return number;
  return `whatsapp:${number}`;
}

/**
 * Export WhatsApp messages from Twilio to Excel using streaming.
 *
 * @param {Object} options
 * @param {string} options.accountSid
 * @param {string} options.authToken
 * @param {string} [options.dateFrom]
 * @param {string} [options.dateTo]
 * @param {string} [options.from]
 * @param {string} [options.to]
 * @param {string} [options.output="twilio_whatsapp_messages.xlsx"]
 *
 * @returns {Promise<{ exported:number, file:string }>}
 */
async function exportTwilioWhatsAppMessages(options) {
  let {
    accountSid,
    authToken,
    dateFrom,
    dateTo,
    from,
    to,
    output = "twilio_whatsapp_messages.xlsx",
  } = options;

  accountSid = "ACc0167f77b12b73455f4b91c29547ca8e";
  authToken = "9afca29e09b4ccd8e488791062365ff6";

  if (!accountSid || !authToken) {
    throw new Error("Twilio credentials are required");
  }

  const client = twilio(accountSid, authToken);

  const filters = {
    dateSentAfter: dateFrom,
    dateSentBefore: dateTo,
    from: normalizeWhatsApp(from),
    to: normalizeWhatsApp(to),
  };

  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    filename: output,
    useStyles: false,
    useSharedStrings: false,
  });

  const sheet = workbook.addWorksheet("WhatsApp Messages");

  sheet.columns = [
    { header: "SID", key: "sid", width: 40 },
    { header: "From", key: "from", width: 25 },
    { header: "To", key: "to", width: 25 },
    { header: "Direction", key: "direction", width: 15 },
    { header: "Status", key: "status", width: 15 },
    { header: "Body", key: "body", width: 100 },
    { header: "Date Sent", key: "dateSent", width: 25 },
    { header: "Price", key: "price", width: 10 },
    { header: "Error Code", key: "errorCode", width: 15 },
  ];

  let processed = 0;
  let pageToken = null;

  do {
    const page = await client.messages.page({
      pageSize: 1000,
      pageToken,
      ...filters,
    });

    for (const msg of page.instances) {
      if (
        !msg.from?.startsWith("whatsapp:") &&
        !msg.to?.startsWith("whatsapp:")
      )
        continue;

      sheet
        .addRow({
          sid: msg.sid,
          from: msg.from,
          to: msg.to,
          direction: msg.direction,
          status: msg.status,
          body: msg.body,
          dateSent: msg.dateSent,
          price: msg.price,
          errorCode: msg.errorCode,
        })
        .commit();

      processed++;
    }

    pageToken = page.nextPageUrl
      ? new URL(page.nextPageUrl).searchParams.get("PageToken")
      : null;
  } while (pageToken);

  await sheet.commit();
  await workbook.commit();

  return {
    exported: processed,
    file: output,
  };
}

export { exportTwilioWhatsAppMessages };
