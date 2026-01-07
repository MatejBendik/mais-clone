/**
 * PDF Generation Utilities
 * 
 * Note: This is a simplified implementation for demonstration.
 * For production, integrate Puppeteer or @react-pdf/renderer
 * 
 * References:
 * - Puppeteer: https://pptr.dev/
 * - React PDF: https://react-pdf.org/
 */

interface CertificateData {
  full_name: string;
  birth_date?: string;
  programme?: string;
  academic_year: string;
  study_form?: string;
  duration?: string;
  purpose: string;
  address?: string;
  dormitory?: string;
  block?: string;
  room?: string;
  contact?: string;
}

/**
 * Generate HTML for certificate preview
 */
export function generateCertificateHTML(
  type: string,
  language: string,
  data: CertificateData
): string {
  const isStudyConfirmation = type === "study_confirmation";
  const isEnglish = language === "en";

  if (isStudyConfirmation) {
    return isEnglish
      ? generateStudyConfirmationEN(data)
      : generateStudyConfirmationSK(data);
  } else {
    return isEnglish
      ? generateAccommodationContractEN(data)
      : generateAccommodationContractSK(data);
  }
}

function generateStudyConfirmationEN(data: CertificateData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Times New Roman', serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    .header { text-align: center; margin-bottom: 40px; }
    .title { font-size: 24px; font-weight: bold; margin: 20px 0; }
    .content { line-height: 1.8; text-align: justify; }
    .signature { margin-top: 60px; display: flex; justify-content: space-between; }
    .signature div { text-align: center; width: 200px; }
    .signature-line { border-top: 1px solid #000; margin-top: 40px; padding-top: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>TECHNICAL UNIVERSITY OF KOŠICE</h1>
    <p>Faculty of Electrical Engineering and Informatics</p>
  </div>
  
  <div class="title">STUDY CONFIRMATION CERTIFICATE</div>
  
  <div class="content">
    <p>This is to certify that <strong>${data.full_name}</strong>${data.birth_date ? `, born on ${new Date(data.birth_date).toLocaleDateString('en-GB')}` : ''}, 
    is currently enrolled as a student at the Faculty of Electrical Engineering and Informatics, Technical University of Košice.</p>
    
    ${data.programme ? `<p>Programme: <strong>${data.programme}</strong></p>` : ''}
    <p>Academic Year: <strong>${data.academic_year}</strong></p>
    ${data.study_form ? `<p>Study Form: <strong>${data.study_form}</strong></p>` : ''}
    ${data.duration ? `<p>Duration: <strong>${data.duration}</strong></p>` : ''}
    
    <p>Purpose: <strong>${data.purpose}</strong></p>
    
    <p style="margin-top: 40px;">Issued on: ${new Date().toLocaleDateString('en-GB')}</p>
  </div>
  
  <div class="signature">
    <div>
      <div class="signature-line">Dean</div>
    </div>
    <div>
      <div class="signature-line">Study Department</div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

function generateStudyConfirmationSK(data: CertificateData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Times New Roman', serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    .header { text-align: center; margin-bottom: 40px; }
    .title { font-size: 24px; font-weight: bold; margin: 20px 0; }
    .content { line-height: 1.8; text-align: justify; }
    .signature { margin-top: 60px; display: flex; justify-content: space-between; }
    .signature div { text-align: center; width: 200px; }
    .signature-line { border-top: 1px solid #000; margin-top: 40px; padding-top: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>TECHNICKÁ UNIVERZITA V KOŠICIACH</h1>
    <p>Fakulta elektrotechniky a informatiky</p>
  </div>
  
  <div class="title">POTVRDENIE O ŠTÚDIU</div>
  
  <div class="content">
    <p>Týmto potvrdzujeme, že <strong>${data.full_name}</strong>${data.birth_date ? `, nar. ${new Date(data.birth_date).toLocaleDateString('sk-SK')}` : ''}, 
    je zapísaný/á ako študent/ka na Fakulte elektrotechniky a informatiky, Technická univerzita v Košiciach.</p>
    
    ${data.programme ? `<p>Študijný program: <strong>${data.programme}</strong></p>` : ''}
    <p>Akademický rok: <strong>${data.academic_year}</strong></p>
    ${data.study_form ? `<p>Forma štúdia: <strong>${data.study_form}</strong></p>` : ''}
    ${data.duration ? `<p>Dĺžka štúdia: <strong>${data.duration}</strong></p>` : ''}
    
    <p>Účel: <strong>${data.purpose}</strong></p>
    
    <p style="margin-top: 40px;">Vydané dňa: ${new Date().toLocaleDateString('sk-SK')}</p>
  </div>
  
  <div class="signature">
    <div>
      <div class="signature-line">Dekan</div>
    </div>
    <div>
      <div class="signature-line">Študijné oddelenie</div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

function generateAccommodationContractEN(data: CertificateData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Times New Roman', serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    .header { text-align: center; margin-bottom: 40px; }
    .title { font-size: 24px; font-weight: bold; margin: 20px 0; }
    .content { line-height: 1.8; }
    .signature { margin-top: 60px; display: flex; justify-content: space-between; }
    .signature div { text-align: center; width: 200px; }
    .signature-line { border-top: 1px solid #000; margin-top: 40px; padding-top: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>TECHNICAL UNIVERSITY OF KOŠICE</h1>
    <p>Accommodation Services</p>
  </div>
  
  <div class="title">ACCOMMODATION CONTRACT</div>
  
  <div class="content">
    <p><strong>Name:</strong> ${data.full_name}</p>
    ${data.address ? `<p><strong>Permanent Address:</strong> ${data.address}</p>` : ''}
    
    <h3>Accommodation Details</h3>
    ${data.dormitory ? `<p><strong>Dormitory:</strong> ${data.dormitory}</p>` : ''}
    ${data.block ? `<p><strong>Block:</strong> ${data.block}</p>` : ''}
    ${data.room ? `<p><strong>Room:</strong> ${data.room}</p>` : ''}
    
    <p><strong>Academic Year:</strong> ${data.academic_year}</p>
    ${data.contact ? `<p><strong>Contact:</strong> ${data.contact}</p>` : ''}
    
    <p style="margin-top: 40px;">Issued on: ${new Date().toLocaleDateString('en-GB')}</p>
  </div>
  
  <div class="signature">
    <div>
      <div class="signature-line">Student</div>
    </div>
    <div>
      <div class="signature-line">Accommodation Office</div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

function generateAccommodationContractSK(data: CertificateData): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Times New Roman', serif; max-width: 800px; margin: 40px auto; padding: 20px; }
    .header { text-align: center; margin-bottom: 40px; }
    .title { font-size: 24px; font-weight: bold; margin: 20px 0; }
    .content { line-height: 1.8; }
    .signature { margin-top: 60px; display: flex; justify-content: space-between; }
    .signature div { text-align: center; width: 200px; }
    .signature-line { border-top: 1px solid #000; margin-top: 40px; padding-top: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>TECHNICKÁ UNIVERZITA V KOŠICIACH</h1>
    <p>Ubytovacie služby</p>
  </div>
  
  <div class="title">ZMLUVA O UBYTOVANÍ</div>
  
  <div class="content">
    <p><strong>Meno:</strong> ${data.full_name}</p>
    ${data.address ? `<p><strong>Trvalá adresa:</strong> ${data.address}</p>` : ''}
    
    <h3>Detaily ubytovania</h3>
    ${data.dormitory ? `<p><strong>Internát:</strong> ${data.dormitory}</p>` : ''}
    ${data.block ? `<p><strong>Blok:</strong> ${data.block}</p>` : ''}
    ${data.room ? `<p><strong>Izba:</strong> ${data.room}</p>` : ''}
    
    <p><strong>Akademický rok:</strong> ${data.academic_year}</p>
    ${data.contact ? `<p><strong>Kontakt:</strong> ${data.contact}</p>` : ''}
    
    <p style="margin-top: 40px;">Vydané dňa: ${new Date().toLocaleDateString('sk-SK')}</p>
  </div>
  
  <div class="signature">
    <div>
      <div class="signature-line">Študent</div>
    </div>
    <div>
      <div class="signature-line">Ubytovacia kancelária</div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Convert HTML to PDF using Puppeteer
 */
export async function htmlToPDF(html: string): Promise<Buffer> {
  const puppeteer = await import('puppeteer');
  
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm',
      },
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}
