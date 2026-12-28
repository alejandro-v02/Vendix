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

/** Aviso de que la contraseña cambió, para que quien no lo hizo reaccione a tiempo. */
export function passwordChangedEmail(fullName: string): Email {
  const name = fullName.split(' ')[0] || 'hola';
  return {
    subject: 'Tu contraseña de Vendix cambió',
    text:
      `Hola ${name},\n\nLa contraseña de tu cuenta de Vendix acaba de cambiar y se cerraron todas tus sesiones abiertas.\n\n` +
      'Si no fuiste tú, restablécela de nuevo desde «¿Olvidaste tu contraseña?» y revisa la seguridad de tu correo.\n\n— Vendix',
    html:
      `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#111">` +
      `<h2 style="margin:0 0 16px">Tu contraseña cambió</h2>` +
      `<p>Hola ${escape(name)}, la contraseña de tu cuenta acaba de cambiar y se cerraron todas tus sesiones abiertas.</p>` +
      `<p style="color:#555;font-size:13px">Si no fuiste tú, restablécela de nuevo desde «¿Olvidaste tu contraseña?» y revisa la seguridad de tu correo.</p>` +
      `</div>`,
  };
}

/** Correo con el enlace para confirmar la dirección de la cuenta. */
export function verificationEmail(
  fullName: string,
  url: string,
  hours: number,
): Email {
  const name = fullName.split(' ')[0] || 'hola';
  return {
    subject: 'Confirma tu correo en Vendix',
    text:
      `Hola ${name},\n\nBienvenido a Vendix. Confirma que este correo es tuyo abriendo el enlace (vale ${hours} horas):\n\n${url}\n\n` +
      'Si no creaste una cuenta, ignora este correo.\n\n— Vendix',
    html:
      `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#111">` +
      `<h2 style="margin:0 0 16px">Confirma tu correo</h2>` +
      `<p>Hola ${escape(name)}, bienvenido a Vendix. Confirma que este correo es tuyo:</p>` +
      `<p style="margin:24px 0"><a href="${escape(url)}" style="background:#2f6bff;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700">Confirmar correo</a></p>` +
      `<p style="color:#555;font-size:13px">El enlace vale ${hours} horas. Si no creaste una cuenta, ignora este correo.</p>` +
      `</div>`,
  };
}

/** Correo que invita a alguien a trabajar en un negocio. */
export function invitationEmail(
  inviterName: string,
  businessName: string,
  roleLabel: string,
  url: string,
  days: number,
): Email {
  return {
    subject: `${inviterName} te invitó a ${businessName} en Vendix`,
    text:
      `${inviterName} te invitó a trabajar en «${businessName}» como ${roleLabel}.\n\n` +
      `Crea tu cuenta (o inicia sesión) con este mismo correo y acepta la invitación desde este enlace (vale ${days} días):\n\n${url}\n\n` +
      'Si no esperabas esta invitación, ignora este correo.\n\n— Vendix',
    html:
      `<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#111">` +
      `<h2 style="margin:0 0 16px">Te invitaron a ${escape(businessName)}</h2>` +
      `<p>${escape(inviterName)} te invitó a trabajar como <b>${escape(roleLabel)}</b>.</p>` +
      `<p style="margin:24px 0"><a href="${escape(url)}" style="background:#2f6bff;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:700">Aceptar invitación</a></p>` +
      `<p style="color:#555;font-size:13px">Usa este mismo correo para crear tu cuenta o iniciar sesión. El enlace vale ${days} días. Si no esperabas esta invitación, ignora este correo.</p>` +
      `</div>`,
  };
}
