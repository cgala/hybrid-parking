// ServicioEmail (tesis 10.8.1 §3): enviarContrato, enviarDetalleCobro, avisarPropietario.
// En el prototipo los envios se SIMULAN con un log del servidor (decision del alcance).
// Si algun dia se conecta un proveedor real (Resend, SES...), solo se toca este modulo.

export const enviarContrato = async ({
  para,
  numero,
  urlPdf,
}: {
  para: string;
  numero: string;
  urlPdf: string;
}) => {
  console.log(
    `📧 [EMAIL SIMULADO] Para: ${para} | Asunto: Tu contrato ${numero} de Hybrid Parking | Adjunto: ${urlPdf}`
  );
};

export const enviarDetalleCobro = async ({
  para,
  detalle,
}: {
  para: string;
  detalle: string;
}) => {
  console.log(`📧 [EMAIL SIMULADO] Para: ${para} | Detalle de cobro: ${detalle}`);
};

export const avisarPropietario = async ({
  para,
  mensaje,
}: {
  para: string;
  mensaje: string;
}) => {
  console.log(`📧 [EMAIL SIMULADO] Para: ${para} | Aviso: ${mensaje}`);
};
