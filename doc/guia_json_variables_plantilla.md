# Guía para generar el archivo JSON del endpoint `/sendMsgJSON`

## 1. Contexto general (para quien no conoce Twilio/WhatsApp)

Este sistema envía mensajes de WhatsApp masivos usando **Twilio** (un proveedor externo que entrega mensajes de WhatsApp) y **plantillas pre-aprobadas** por Meta/WhatsApp.

Una "plantilla" es un mensaje fijo, previamente aprobado, que tiene **espacios variables** (huecos) que se completan en el momento de enviar. No se puede mandar cualquier texto libre: solo se puede rellenar esos huecos con datos puntuales (nombre, número de cuenta, importe, etc).

En tu plantilla de ejemplo:

```
Sr/a. Contribuyente *[1]* adjuntamos Cedulón Tasa a la Propiedad - CTA [2] de su *Inmueble Manzana* [3] *Lote* [4] con un total de deuda de [5]
*COMUNA VILLA QUILLINZO*
```

Los `[1]` a `[5]` son 5 "huecos" que hay que completar con un dato distinto **por cada contribuyente/destinatario**. Todo lo demás (el texto fijo, negritas, el nombre de la comuna) ya está aprobado y no se toca.

Tu trabajo, como programador de tu sistema, es generar **un archivo `.json`** con los datos de cada destinatario y cada envío, y subirlo a nuestro endpoint. Nuestro sistema se encarga de tomar ese archivo, armar cada mensaje reemplazando `[1]…[5]` por los valores que le pases, y enviarlo por WhatsApp a través de Twilio.

## 2. Qué tenés que producir

Un archivo de texto plano con extensión `.json`, codificado en **UTF-8**, con **un objeto (diccionario) que contiene un registro por cada mensaje a enviar**.

- La clave de cada registro puede ser cualquier texto (recomendamos usar un número correlativo como string: `"1"`, `"2"`, `"3"`, …). Esa clave no se usa para nada del contenido del mensaje, es solo un identificador de fila.
- El valor de cada clave es un objeto con los campos que se detallan en el punto 3.

Es un **objeto**, **no un arreglo**. Estructura general:

```json
{
  "1": { ...datos del envío 1... },
  "2": { ...datos del envío 2... },
  "3": { ...datos del envío 3... }
}
```

## 3. Campos de cada registro

| Campo          | Obligatorio | Tipo   | Descripción |
|----------------|:-----------:|--------|-------------|
| `numero`       | Sí          | string | Número de WhatsApp del destinatario. **Solo dígitos**, con código de país y de área, sin espacios, sin `+`, sin guiones ni paréntesis. Ejemplo Argentina: `5493511234567` (54 = país, 9 = celular, 351 = área, resto = número). |
| `variable_01`  | Sí (si la plantilla lo usa) | string | Va en el hueco `[1]` de la plantilla. |
| `variable_02`  | Sí (si la plantilla lo usa) | string | Va en el hueco `[2]`. |
| `variable_03`  | Sí (si la plantilla lo usa) | string | Va en el hueco `[3]`. |
| `variable_04`  | Sí (si la plantilla lo usa) | string | Va en el hueco `[4]`. |
| `variable_05`  | Sí (si la plantilla lo usa) | string | Va en el hueco `[5]`. |
| `variable_06` a `variable_10` | No | string | Reservados por si la plantilla tuviera más de 5 huecos. Tu plantilla actual solo usa hasta `[5]`, así que no hace falta enviarlos. |
| `id_plantilla` | Recomendado | string | Identificador de la plantilla aprobada en Twilio (lo llaman "Content SID", es un código que arranca con `HX...`). **Nosotros te lo vamos a proveer** una vez demos de alta la plantilla de la Comuna Villa Quillinzo. Si se omite o va vacío, el sistema usa la plantilla configurada por defecto para el cliente. |

**Importante sobre el orden**: `variable_01` corresponde siempre al primer hueco `[1]` de la plantilla, `variable_02` al segundo `[2]`, y así sucesivamente. Es un mapeo fijo por posición, no por nombre.

**Importante sobre valores vacíos**: si un campo `variable_0X` viene vacío (`""`), `null` o no se envía, el sistema **no completa ese hueco** en el mensaje (queda literalmente el placeholder sin reemplazar, o Twilio puede rechazar el envío). Como tu plantilla usa `[1]` a `[5]`, esos 5 campos deben venir siempre con un valor de texto real.

## 4. Ejemplo completo aplicado a tu plantilla

Plantilla:
```
Sr/a. Contribuyente *[1]* adjuntamos Cedulón Tasa a la Propiedad - CTA [2] de su *Inmueble Manzana* [3] *Lote* [4] con un total de deuda de [5]
*COMUNA VILLA QUILLINZO*
```

Mapeo:

- `[1]` → Nombre del contribuyente → `variable_01`
- `[2]` → Número de CTA (Cuenta Tributaria) → `variable_02`
- `[3]` → Manzana → `variable_03`
- `[4]` → Lote → `variable_04`
- `[5]` → Total de deuda → `variable_05`

Archivo `envios.json` de ejemplo, con 2 contribuyentes:

```json
{
  "1": {
    "numero": "5493511234567",
    "variable_01": "Juan Pérez",
    "variable_02": "45123",
    "variable_03": "12",
    "variable_04": "8",
    "variable_05": "$ 15.320,50",
    "id_plantilla": "HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
  },
  "2": {
    "numero": "5493516789012",
    "variable_01": "María Gómez",
    "variable_02": "45890",
    "variable_03": "3",
    "variable_04": "22",
    "variable_05": "$ 8.750,00",
    "id_plantilla": "HXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
  }
}
```

Esto generaría, para el contribuyente 1, un mensaje de WhatsApp con el texto:

```
Sr/a. Contribuyente *Juan Pérez* adjuntamos Cedulón Tasa a la Propiedad - CTA 45123 de su *Inmueble Manzana* 12 *Lote* 8 con un total de deuda de $ 15.320,50
*COMUNA VILLA QUILLINZO*
```

## 5. Cómo se envía el archivo al sistema

- **Endpoint:** `POST /sendMsgJSON`
- **Formato del pedido:** `multipart/form-data` (form de subida de archivo, no JSON puro en el body)
- **Campos del formulario:**
  - `id_cliente`: número identificador del cliente/comuna dentro de nuestro sistema (te lo vamos a proveer nosotros, es un dato de configuración interno, no algo que generes vos).
  - `file`: el archivo `.json` armado según lo descripto arriba.
- **Límite de tamaño:** 5 MB por archivo.
- **Tipo de archivo aceptado:** debe tener extensión/contenido JSON válido.

Ejemplo de prueba con `curl`:

```bash
curl -X POST "https://<host-del-servicio>/sendMsgJSON" \
  -F "id_cliente=XXXX" \
  -F "file=@envios.json"
```

(Reemplazar `<host-del-servicio>` y `XXXX` por los valores reales que te proveamos.)

### Respuesta esperada

Si todo salió bien:
```json
{ "estado": true, "error": null }
```

El envío de los mensajes es **asíncrono y secuencial** del lado del servidor (se procesan uno por uno con una pequeña pausa entre cada uno para no saturar Twilio), por lo que la respuesta HTTP confirma que el proceso arrancó correctamente, no que cada mensaje individual ya fue entregado al destinatario final.

## 6. Checklist antes de enviar el archivo

- [ ] El archivo es JSON válido (podés validarlo en cualquier validador online o con `JSON.parse` en JavaScript / `json.loads` en Python antes de enviarlo).
- [ ] Es un **objeto**, no un arreglo (`{ }` en la raíz, no `[ ]`).
- [ ] Cada registro tiene `numero` con solo dígitos (sin `+`, espacios, guiones ni paréntesis) y con el código de país incluido.
- [ ] Cada registro tiene `variable_01` a `variable_05` completos (ninguno vacío), en el orden correcto según la plantilla.
- [ ] El archivo está codificado en UTF-8 (para que tildes y `ñ` no se rompan).
- [ ] El archivo pesa menos de 5 MB.
- [ ] Se envía junto con el `id_cliente` correcto que te vamos a proveer.

## 7. Dudas frecuentes

**¿Puedo mandar más de 5 variables aunque la plantilla solo use 5?**
Sí, no hay problema, simplemente no se usan. Pero si la plantilla usa 5, no pueden faltar ninguna de esas 5.

**¿El orden de las claves del JSON (`"1"`, `"2"`, …) importa?**
No, solo tienen que ser claves únicas dentro del archivo. El orden de procesamiento sigue el orden en que aparecen en el archivo.

**¿Qué pasa si el número de WhatsApp está mal formado?**
El envío para ese registro puntual va a fallar (Twilio lo va a rechazar), pero no afecta al resto de los envíos del archivo.

**¿De dónde saco el `id_plantilla`?**
Es un dato que nosotros configuramos cuando damos de alta la plantilla "Cedulón Tasa a la Propiedad" en Twilio para la Comuna Villa Quillinzo. Te lo vamos a pasar una vez esté aprobada. Si no lo tenés todavía, podés omitir el campo — el sistema usará la plantilla por defecto configurada para tu cliente (pero **si tenés más de una plantilla asociada al mismo `id_cliente`, es indispensable indicar `id_plantilla` en cada registro** para que se use la correcta).
