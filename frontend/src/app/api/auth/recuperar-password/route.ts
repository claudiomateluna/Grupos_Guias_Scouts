import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { loadSiteConfig } from '@/lib/site-config';

export async function POST(request: Request) {
  try {
    const { rut } = await request.json();

    if (!rut || typeof rut !== 'string') {
      return NextResponse.json({ error: 'El R.U.T. es requerido' }, { status: 400 });
    }

    // Normalizar formato de RUT (sin puntos, con guion y mayúscula)
    let rutLimpio = rut.trim().toUpperCase().replace(/\./g, '');
    if (!rutLimpio.includes('-') && rutLimpio.length > 1) {
      rutLimpio = rutLimpio.slice(0, -1) + '-' + rutLimpio.slice(-1);
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const resendApiKey = process.env.RESEND_API_KEY || process.env.SMTP_PASS;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://scout.cl';

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('Configuración de Supabase incompleta (URL o Service Role Key)');
      return NextResponse.json({ error: 'Servicio de autenticación no disponible' }, { status: 500 });
    }

    if (!resendApiKey) {
      console.error('API Key de Resend no configurada (RESEND_API_KEY o SMTP_PASS)');
      return NextResponse.json({ error: 'Servicio de correo no configurado' }, { status: 500 });
    }

    // Cargar configuración de branding del grupo
    const siteConfig = await loadSiteConfig();
    const nombreGrupo = siteConfig?.branding?.nombre_grupo || 'Grupo de Guías y Scouts';
    const nombreCorto = siteConfig?.branding?.nombre_corto || 'Mi Grupo Scout';
    const pretitulo = siteConfig?.branding?.pretitulo || 'Guías y Scouts';
    let siteDomain = 'scout.cl';
    try {
      siteDomain = new URL(siteUrl).hostname;
    } catch {
      siteDomain = 'scout.cl';
    }
    const fromEmail = process.env.RESEND_FROM_EMAIL || `${nombreCorto} <contacto@${siteDomain}>`;

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // 1. Buscar perfil por RUT
    const { data: perfil, error: perfilError } = await supabaseAdmin
      .from('perfiles')
      .select('id, email, nombres, apellidos')
      .eq('rut', rutLimpio)
      .single();

    if (perfilError || !perfil || !perfil.email) {
      // Por seguridad para prevenir enumeración de usuarios, devolvemos success genérico
      return NextResponse.json({ 
        success: true, 
        message: 'Si el R.U.T. coincide con un usuario registrado, se ha enviado un correo con las instrucciones.' 
      });
    }

    // 2. Generar enlace de recuperación vía Supabase Admin Auth
    const authEmail = `${rutLimpio}@nuamana.cl`;
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'recovery',
      email: authEmail,
      options: {
        redirectTo: `${siteUrl}/cambiar-contrasena`
      }
    });

    if (linkError || !linkData?.properties?.action_link) {
      console.error('Error generando action_link:', linkError);
      return NextResponse.json({ error: 'No se pudo generar el enlace de recuperación' }, { status: 500 });
    }

    // 3. Normalizar action_link para entornos de producción/desarrollo
    const actionLink = linkData.properties.action_link;
    const urlObj = new URL(actionLink);
    const redirectUrl = new URL(siteUrl);
    urlObj.protocol = redirectUrl.protocol;
    urlObj.host = redirectUrl.host;
    urlObj.port = redirectUrl.port;
    const resetUrl = urlObj.toString();

    // 4. Enviar correo a la casilla REAL del usuario vía Resend
    const nombreUsuario = [perfil.nombres, perfil.apellidos].filter(Boolean).join(' ') || 'Hermano Scout';
    const emailHtml = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; width: 100%; margin: 0 auto; padding: 35px 30px; border: 1px solid #001558; border-radius: 20px; background-color: #ffffff; color: #1b1b1b; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); box-sizing: border-box;">
        
        <!-- Encabezado con Identidad de Marca -->
        <div style="text-align: center; margin-bottom: 25px;">
          <h3 style="color: #1b1b1b; margin: 0; font-size: 1.4em; line-height: 1;">
            ${pretitulo}
          </h3>
          <h1 style="color: #001558; margin: 8px 0; font-size: 1.8em; text-transform: uppercase; font-weight: bold; line-height: 1.1;">
            ${nombreCorto}
          </h1>
          <span style="font-size: 0.85em; color: #71717a; text-transform: uppercase; font-weight: bold; letter-spacing: 1px;">
            Recupera tu Contraseña
          </span>
        </div>
        
        <hr style="border: 0; border-top: 1px solid #001558; margin-bottom: 25px;" />
        
        <!-- Contenido y Saludo -->
        <p style="font-size: 1em; line-height: 1.6; color: #1b1b1b; margin-top: 0;">
          Hola <strong>${nombreUsuario}</strong>,
        </p>
        
        <p style="font-size: 0.95em; line-height: 1.6; color: #3f3f46;">
          Hemos recibido una solicitud para restablecer la contraseña asociada a tu R.U.T. <strong>${rutLimpio}</strong>.
        </p>
        
        <p style="font-size: 0.95em; line-height: 1.6; color: #3f3f46;">
          Para definir una nueva contraseña, haz clic en el siguiente botón:
        </p>
        
        <!-- Botón de Llamado a la Acción (CTA) -->
        <div style="text-align: center; margin: 35px 0;">
          <a href="${resetUrl}" target="_blank" style="background-color: #001558; color: #ffffff; text-decoration: none; padding: 14px 30px; font-weight: bold; font-size: 0.95em; border-radius: 14px; display: inline-block; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 4px 10px rgba(0, 21, 88, 0.3);">
            Restablecer Mi Contraseña
          </a>
        </div>
        
        <!-- Enlace alternativo si el botón no funciona -->
        <p style="font-size: 0.85em; line-height: 1.5; color: #71717a; word-break: break-all;">
          Si el botón no funciona, copia y pega el siguiente enlace en tu navegador:<br>
          <a href="${resetUrl}" target="_blank" style="color: #001558; text-decoration: underline;">${resetUrl}</a>
        </p>
        
        <!-- Advertencia de Seguridad -->
        <div style="background-color: #fef2f2; border: 1px solid #fee2e2; border-radius: 12px; padding: 15px; margin: 25px 0;">
          <p style="margin: 0; font-size: 0.85em; color: #991b1b; line-height: 1.4;">
            <strong>Importante:</strong> Al ingresar tu nueva contraseña, se actualizará tu clave para iniciar sesión directamente con tu R.U.T.
          </p>
        </div>
        
        <!-- Nota de Expiración y Seguridad -->
        <p style="font-size: 0.85em; line-height: 1.5; color: #71717a; text-align: center;">
          Este enlace es de uso único y expirará pronto por tu seguridad. Si no solicitaste este cambio, puedes ignorar este mensaje; tu cuenta continúa segura.
        </p>
        
        <hr style="border: 0; border-top: 1px solid #e4e4e7; margin: 25px 0;" />
        
        <!-- Pie Institucional -->
        <div style="text-align: center; font-size: 0.8em; color: #a1a1aa; line-height: 1.5;">
          <a href="${siteUrl}" target="_blank" style="color: #3f3f46; text-decoration: none;">${nombreGrupo}</a><br>
          <strong>Siempre Listos para Servir</strong><br>
          <a href="${siteUrl}" target="_blank" style="color: #001558; text-decoration: none; font-weight: bold;">${siteDomain}</a>
        </div>
      </div>
    `;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendApiKey}`
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [perfil.email],
        subject: `Recuperación de Contraseña - ${nombreCorto}`,
        html: emailHtml
      })
    });

    if (!resendRes.ok) {
      const errorData = await resendRes.json();
      console.error('Error enviando email vía Resend:', errorData);
      return NextResponse.json({ error: 'Error al enviar el correo' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Si el R.U.T. coincide con un usuario registrado, se ha enviado un correo con las instrucciones.' 
    });
  } catch (error) {
    console.error('Error en solicitar recuperación:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
