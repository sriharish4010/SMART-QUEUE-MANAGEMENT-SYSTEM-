const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const reportService = require('../services/reportService');
const Appointment = require('../models/Appointment');

/**
 * GET /api/reports/appointments/pdf
 * Generate and download PDF report of appointments
 */
router.get('/appointments/pdf', verifyToken, async (req, res) => {
  try {
    console.log('📄 Generating PDF report...');
    console.log('📅 Query params:', req.query);

    const { startDate, endDate, doctor, status } = req.query;

    // Build query
    const query = {};
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.date.$gte = start;
        console.log('📅 Start date filter:', start.toISOString());
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
        console.log('📅 End date filter:', end.toISOString());
      }
    }
    
    if (doctor && doctor !== 'all') query.doctor = doctor;
    if (status && status !== 'all') query.status = status;

    console.log('🔍 MongoDB query:', JSON.stringify(query, null, 2));

    // Fetch appointments
    const appointments = await Appointment.find(query)
      .populate('patient', 'name phone email')
      .populate('doctor', 'name specialization')
      .sort({ date: -1, tokenNumber: 1 });

    console.log(`📊 Found ${appointments.length} appointments for PDF report`);

    // Generate PDF
    const pdfBuffer = await reportService.generateAppointmentsPDF(appointments, {
      startDate,
      endDate,
      doctor,
      status
    });

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=appointments_report_${Date.now()}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.send(pdfBuffer);
    
    console.log('✅ PDF report generated and sent successfully');
  } catch (error) {
    console.error('❌ Error generating PDF report:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error generating PDF report', 
      error: error.message 
    });
  }
});

/**
 * GET /api/reports/appointments/excel
 * Generate and download Excel report of appointments
 */
router.get('/appointments/excel', verifyToken, async (req, res) => {
  try {
    console.log('📊 Generating Excel report...');

    const { startDate, endDate, doctor, status } = req.query;

    // Build query
    const query = {};
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        query.date.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end;
      }
    }
    
    if (doctor && doctor !== 'all') query.doctor = doctor;
    if (status && status !== 'all') query.status = status;

    // Fetch appointments
    const appointments = await Appointment.find(query)
      .populate('patient', 'name phone email')
      .populate('doctor', 'name specialization')
      .sort({ date: -1, tokenNumber: 1 });

    console.log(`📊 Found ${appointments.length} appointments for Excel report`);

    // Generate Excel
    const workbook = await reportService.generateAppointmentsExcel(appointments, {
      startDate,
      endDate,
      doctor,
      status
    });

    // Set headers for Excel download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=appointments_report_${Date.now()}.xlsx`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();
    
    console.log('✅ Excel report generated and sent successfully');
  } catch (error) {
    console.error('❌ Error generating Excel report:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error generating Excel report', 
      error: error.message 
    });
  }
});

/**
 * GET /api/reports/summary
 * Get a summary of available reports
 */
router.get('/summary', verifyToken, async (req, res) => {
  try {
    const total = await Appointment.countDocuments();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayCount = await Appointment.countDocuments({
      date: { $gte: today, $lt: tomorrow }
    });

    const thisWeek = new Date(today);
    thisWeek.setDate(thisWeek.getDate() - 7);
    const weekCount = await Appointment.countDocuments({
      date: { $gte: thisWeek }
    });

    const thisMonth = new Date(today);
    thisMonth.setMonth(thisMonth.getMonth() - 1);
    const monthCount = await Appointment.countDocuments({
      date: { $gte: thisMonth }
    });

    res.json({
      success: true,
      summary: {
        totalAppointments: total,
        todayAppointments: todayCount,
        weekAppointments: weekCount,
        monthAppointments: monthCount
      },
      availableFormats: ['PDF', 'Excel'],
      filters: {
        dateRange: 'Filter by start and end date',
        doctor: 'Filter by specific doctor',
        status: 'Filter by appointment status'
      }
    });
  } catch (error) {
    console.error('Error fetching report summary:', error);
    res.status(500).json({ 
      success: false,
      message: 'Error fetching report summary', 
      error: error.message 
    });
  }
});

module.exports = router;
