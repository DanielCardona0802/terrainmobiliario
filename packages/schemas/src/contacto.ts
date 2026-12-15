/** Datos de contacto de TERRA. Un solo lugar para cambiarlos. */
export const CONTACTO = {
  whatsapp: '573126404481',
  whatsappVisible: '+57 312 640 4481',
  // Una red vacía no se muestra en el sitio.
  redes: {
    instagram: 'https://www.instagram.com/terraventasinmobiliarias/',
    facebook: 'https://www.facebook.com/profile.php?id=61586615124909',
    tiktok: '',
  },
} as const;

/** Enlace a WhatsApp con el mensaje ya escrito. */
export function enlaceWhatsApp(mensaje: string, numero: string = CONTACTO.whatsapp): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}

export function formatoPrecio(valor: number): string {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(valor);
}
