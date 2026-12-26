export interface Email {
  subject: string;
  text: string;
  html: string;
}

const escape = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Correo con el enlace para elegir una contraseña nueva. */
export function passwordResetEmail(
  fullName: string,
  url: string,
  minutes: number,
): Email {
  const name = fullName.split(' ')[0] || 'hola';
  return {
    subject: 'Restablece tu contraseña de Vendix',
    text:
      `Hola ${name},\n\n` +
      `Recibimos una solicitud para cambiar tu contraseña. Abre este enlace para elegir una nueva (vale ${minutes} minutos y solo se puede usar una vez):\n\n${url}\n\n` +
      'Si no fuiste tú, ignora este correo: tu contraseña no cambia.\n\n— Vendix',
    html:
      `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#111">` +
      `<h2 style="margin:0 0 16px">Restablece tu contraseña</h2>` +
      `<p>Hola ${escape(name)}, recibimos una solicitud para cambiar tu contraseña.</p>` +
      `<p style="margin:24px 0"><a href="${escape(url)}" style="background:#2f6bff;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700">Elegir contraseña nueva</a></p>` +
      `<p style="color:#555;font-size:13px">El enlace vale ${minutes} minutos y solo se puede usar una vez. Si no fuiste tú, ignora este correo: tu contraseña no cambia.</p>` +
      `</div>`,
  };
}
