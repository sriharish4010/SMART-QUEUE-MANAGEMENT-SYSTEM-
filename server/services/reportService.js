const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

/**
 * Generate PDF Report for Appointments
 * @param {Array} appointments - Array of appointment objects
 * @param {Object} filters - Filter criteria (date range, doctor, status)
 */
const generateAppointmentsPDF = async (appointments, filters = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      // Collect PDF data
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(24)
         .fillColor('#3B82F6')
         .text('Smart Queue Management System', { align: 'center' });
      
      doc.moveDown(0.5);
      doc.fontSize(18)
         .fillColor('#1F2937')
         .text('Appointments Report', { align: 'center' });
      
      doc.moveDown(0.5);
      doc.fontSize(10)
         .fillColor('#6B7280')
         .text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      
      // Filters information
      if (filters.startDate || filters.endDate) {
        doc.moveDown();
        doc.fontSize(10)
           .fillColor('#374151')
           .text(`Period: ${filters.startDate || 'All'} to ${filters.endDate || 'Now'}`, { align: 'center' });
      }

      doc.moveDown(1);
      doc.moveTo(50, doc.y)
         .lineTo(550, doc.y)
         .stroke('#E5E7EB');
      doc.moveDown();

      // Summary statistics
      const total = appointments.length;
      const completed = appointments.filter(a => a.status === 'completed').length;
      const cancelled = appointments.filter(a => a.status === 'cancelled').length;
      const scheduled = appointments.filter(a => a.status === 'scheduled').length;

      doc.fontSize(12).fillColor('#1F2937').text('Summary:', { underline: true });
      doc.moveDown(0.3);
      doc.fontSize(10)
         .text(`Total Appointments: ${total}`, { indent: 20 })
         .text(`Completed: ${completed}`, { indent: 20 })
         .text(`Scheduled: ${scheduled}`, { indent: 20 })
         .text(`Cancelled: ${cancelled}`, { indent: 20 });

      doc.moveDown(1);
      doc.moveTo(50, doc.y)
         .lineTo(550, doc.y)
         .stroke('#E5E7EB');
      doc.moveDown();

      // Table header
      const tableTop = doc.y;
      const colWidths = {
        token: 50,
        patient: 120,
        doctor: 100,
        date: 80,
        time: 60,
        status: 70
      };

      doc.fontSize(9)
         .fillColor('#FFFFFF')
         .rect(50, tableTop, 500, 20)
         .fill('#3B82F6');

      doc.fillColor('#FFFFFF')
         .text('Token', 55, tableTop + 5, { width: colWidths.token })
         .text('Patient', 105, tableTop + 5, { width: colWidths.patient })
         .text('Doctor', 225, tableTop + 5, { width: colWidths.doctor })
         .text('Date', 325, tableTop + 5, { width: colWidths.date })
         .text('Time', 405, tableTop + 5, { width: colWidths.time })
         .text('Status', 465, tableTop + 5, { width: colWidths.status });

      // Table rows
      let y = tableTop + 25;
      doc.fillColor('#1F2937');

      for (let i = 0; i < appointments.length; i++) {
        const apt = appointments[i];
        
        // Check if we need a new page
        if (y > 700) {
          doc.addPage();
          y = 50;
        }

        // Alternating row colors
        if (i % 2 === 0) {
          doc.rect(50, y - 3, 500, 18)
             .fill('#F9FAFB');
        }

        doc.fontSize(8)
           .fillColor('#1F2937')
           .text(apt.tokenNumber || 'N/A', 55, y, { width: colWidths.token })
           .text(apt.patient?.name || 'N/A', 105, y, { width: colWidths.patient })
           .text(apt.doctor?.name || 'N/A', 225, y, { width: colWidths.doctor })
           .text(new Date(apt.date).toLocaleDateString(), 325, y, { width: colWidths.date })
           .text(apt.timeSlot || 'N/A', 405, y, { width: colWidths.time });

        // Status with color
        const statusColors = {
          completed: '#10B981',
          scheduled: '#3B82F6',
          cancelled: '#EF4444',
          'in-progress': '#F59E0B'
        };
        doc.fillColor(statusColors[apt.status] || '#6B7280')
           .text(apt.status.toUpperCase(), 465, y, { width: colWidths.status });

        y += 18;
      }

      // Footer
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.fontSize(8)
           .fillColor('#9CA3AF')
           .text(
             `Page ${i + 1} of ${pages.count}`,
             50,
             doc.page.height - 50,
             { align: 'center' }
           );
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Generate Excel Report for Appointments
 * @param {Array} appointments - Array of appointment objects
 * @param {Object} filters - Filter criteria
 */
const generateAppointmentsExcel = async (appointments, filters = {}) => {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Smart Queue Management System';
    workbook.created = new Date();

    // Main sheet - All appointments
    const worksheet = workbook.addWorksheet('All Appointments');

    // Set column headers and widths
    worksheet.columns = [
      { header: 'Token Number', key: 'tokenNumber', width: 15 },
      { header: 'Patient Name', key: 'patientName', width: 25 },
      { header: 'Patient Phone', key: 'patientPhone', width: 15 },
      { header: 'Patient Email', key: 'patientEmail', width: 30 },
      { header: 'Doctor Name', key: 'doctorName', width: 25 },
      { header: 'Specialization', key: 'specialization', width: 20 },
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Time Slot', key: 'timeSlot', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Queue Position', key: 'queuePosition', width: 15 },
      { header: 'Estimated Wait', key: 'estimatedWaitTime', width: 15 },
      { header: 'Description', key: 'description', width: 30 },
      { header: 'Arrived At', key: 'arrivedAt', width: 20 },
      { header: 'Created At', key: 'createdAt', width: 20 }
    ];

    // Style the header row
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3B82F6' }
    };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(1).height = 25;

    // Add data rows
    appointments.forEach(apt => {
      const row = worksheet.addRow({
        tokenNumber: apt.tokenNumber,
        patientName: apt.patient?.name || 'N/A',
        patientPhone: apt.patient?.phone || 'N/A',
        patientEmail: apt.patient?.email || 'N/A',
        doctorName: apt.doctor?.name || 'N/A',
        specialization: apt.doctor?.specialization || 'N/A',
        date: new Date(apt.date).toLocaleDateString(),
        timeSlot: apt.timeSlot,
        status: apt.status.toUpperCase(),
        queuePosition: apt.queuePosition || 'N/A',
        estimatedWaitTime: apt.estimatedWaitTime ? `${apt.estimatedWaitTime} min` : 'N/A',
        description: apt.description || '',
        arrivedAt: apt.arrivedAt ? new Date(apt.arrivedAt).toLocaleString() : 'N/A',
        createdAt: new Date(apt.createdAt).toLocaleString()
      });

      // Color code by status
      const statusColors = {
        COMPLETED: 'FFD1FAE5',
        SCHEDULED: 'FFDBEAFE',
        CANCELLED: 'FFFEE2E2',
        'IN-PROGRESS': 'FFFEF3C7'
      };
      
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: statusColors[apt.status.toUpperCase()] || 'FFFFFFFF' }
      };
    });

    // Add borders to all cells
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell(cell => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
        };
      });
    });

    // Summary sheet
    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Value', key: 'value', width: 20 }
    ];

    summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    summarySheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3B82F6' }
    };

    const summary = [
      { metric: 'Total Appointments', value: appointments.length },
      { metric: 'Completed', value: appointments.filter(a => a.status === 'completed').length },
      { metric: 'Scheduled', value: appointments.filter(a => a.status === 'scheduled').length },
      { metric: 'Cancelled', value: appointments.filter(a => a.status === 'cancelled').length },
      { metric: 'In Progress', value: appointments.filter(a => a.status === 'in-progress').length },
      { metric: 'Report Generated', value: new Date().toLocaleString() }
    ];

    summary.forEach(item => {
      summarySheet.addRow(item);
    });

    // Status breakdown sheet
    const statusSheet = workbook.addWorksheet('By Status');
    const statusGroups = {};
    
    appointments.forEach(apt => {
      if (!statusGroups[apt.status]) {
        statusGroups[apt.status] = [];
      }
      statusGroups[apt.status].push(apt);
    });

    Object.keys(statusGroups).forEach((status, index) => {
      if (index > 0) statusSheet.addRow([]);
      
      statusSheet.addRow([`${status.toUpperCase()} (${statusGroups[status].length} appointments)`]);
      statusSheet.getRow(statusSheet.lastRow.number).font = { bold: true, size: 12 };
      
      statusSheet.addRow(['Token', 'Patient', 'Doctor', 'Date', 'Time']);
      statusSheet.getRow(statusSheet.lastRow.number).font = { bold: true };
      statusSheet.getRow(statusSheet.lastRow.number).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE5E7EB' }
      };
      
      statusGroups[status].forEach(apt => {
        statusSheet.addRow([
          apt.tokenNumber,
          apt.patient?.name || 'N/A',
          apt.doctor?.name || 'N/A',
          new Date(apt.date).toLocaleDateString(),
          apt.timeSlot
        ]);
      });
    });

    return workbook;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  generateAppointmentsPDF,
  generateAppointmentsExcel
};
