import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { authenticate, requireFarmOwner } from '../middleware/auth.js';
import Batch from '../models/Batch.js';
import DailyRecord from '../models/DailyRecord.js';
import Expense from '../models/Expense.js';
import { calculateMortality } from '../utils/farmCalculations.js';

const router = Router(); router.use(authenticate, requireFarmOwner);
function header(doc, title, subtitle) {
  doc.font('Helvetica-Bold').fontSize(19).fillColor('#173d2b').text('SHIVRATNA POULTRY');
  doc.moveDown(.2).font('Helvetica-Bold').fontSize(15).fillColor('#26392b').text(title);
  doc.moveDown(.2).font('Helvetica').fontSize(9).fillColor('#68746b').text(subtitle);
  doc.moveDown().strokeColor('#dce3d9').moveTo(50, doc.y).lineTo(545, doc.y).stroke().moveDown();
}
router.get('/batches/:id.pdf', async (req, res, next) => {
  try {
    const batch = await Batch.findOne({ _id: req.params.id, owner: req.user._id }).populate('shed', 'name identificationNumber type');
    if (!batch) return res.status(404).json({ error: { code: 'BATCH_NOT_FOUND', message: 'Batch not found.' } });
    const [records, expenses] = await Promise.all([DailyRecord.find({ batch: batch._id, owner: req.user._id }).sort({ recordDate: 1 }).limit(500), Expense.find({ batch: batch._id, owner: req.user._id }).sort({ date: 1 }).limit(500)]);
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Batch report ${batch.batchId}`, Author: 'Shivratna Poultry' } });
    res.setHeader('Content-Type', 'application/pdf'); res.setHeader('Content-Disposition', `attachment; filename="batch-${batch.batchId.replace(/[^a-zA-Z0-9_-]/g, '-')}-report.pdf"`);
    doc.pipe(res); header(doc, `Batch report · ${batch.batchId}`, `Generated ${new Date().toLocaleString('en-IN', { timeZone: process.env.FARM_TIME_ZONE || 'Asia/Kolkata' })}`);
    const mortality = calculateMortality(batch.initialBirds, batch.cumulativeMortality);
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#26392b').text('Flock overview');
    doc.moveDown(.4).font('Helvetica').fontSize(10).fillColor('#333').text(`Batch: ${batch.name}    Status: ${batch.status}    Shed: ${batch.shed?.name || '—'}`);
    doc.text(`Placement: ${batch.placementDate.toISOString().slice(0, 10)}    Initial birds: ${batch.initialBirds}`);
    doc.text(`Mortality: ${batch.cumulativeMortality} (${mortality.mortalityPercent}%)    Current live birds: ${mortality.liveBirds}`);
    const totals = records.reduce((a, r) => ({ bags: a.bags + r.feedBags, kg: a.kg + r.feedKilograms, water: a.water + r.waterLitres }), { bags: 0, kg: 0, water: 0 });
    doc.text(`Feed recorded: ${totals.bags} bags / ${totals.kg} kg    Water: ${totals.water} L`);
    doc.text(`FCR: not calculated (complete, corresponding weight data is required).`);
    doc.moveDown().font('Helvetica-Bold').fontSize(11).fillColor('#26392b').text(`Daily records (${records.length})`);
    doc.moveDown(.4).font('Helvetica-Bold').fontSize(8).text('DATE          MORTALITY   FEED BAGS   FEED KG   WATER L   TEMP °C   RH %', { width: 500 });
    doc.font('Helvetica').fontSize(8).fillColor('#333');
    for (const r of records) doc.text(`${r.recordDate.toISOString().slice(0, 10)}          ${r.mortality}                 ${r.feedBags}                ${r.feedKilograms}             ${r.waterLitres}          ${r.temperatureC ?? '—'}          ${r.humidityPercent ?? '—'}`, { width: 500 });
    doc.moveDown().font('Helvetica-Bold').fontSize(11).fillColor('#26392b').text(`Operational expenses (${expenses.length})`);
    doc.moveDown(.4).font('Helvetica-Bold').fontSize(8).text('DATE                 CATEGORY                       AMOUNT       DESCRIPTION');
    doc.font('Helvetica').fontSize(8).fillColor('#333');
    for (const e of expenses) doc.text(`${e.date.toISOString().slice(0, 10)}           ${e.category}                    ${e.amount.toFixed(2)}       ${e.description.slice(0, 55)}`);
    doc.moveDown().font('Helvetica').fontSize(8).fillColor('#778077').text('Contract settlement amounts are excluded. FCR is omitted when reliable corresponding data is unavailable.');
    doc.end();
  } catch (error) { next(error); }
});
router.get('/summary.pdf', async (req, res, next) => {
  try {
    const from = req.query.from && !Number.isNaN(Date.parse(req.query.from)) ? new Date(req.query.from) : new Date(Date.now() - 30 * 86_400_000);
    const to = req.query.to && !Number.isNaN(Date.parse(req.query.to)) ? new Date(req.query.to) : new Date();
    const [batches, records, expenses] = await Promise.all([Batch.find({ owner: req.user._id, placementDate: { $gte: from, $lte: to } }).sort({ placementDate: 1 }).limit(500), DailyRecord.find({ owner: req.user._id, recordDate: { $gte: from, $lte: to } }).limit(5000), Expense.find({ owner: req.user._id, date: { $gte: from, $lte: to } }).limit(5000)]);
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: 'Farm activity report', Author: 'Shivratna Poultry' } });
    res.setHeader('Content-Type', 'application/pdf'); res.setHeader('Content-Disposition', 'attachment; filename="shivratna-farm-activity-report.pdf"');
    doc.pipe(res); header(doc, 'Farm activity report', `${from.toISOString().slice(0, 10)} to ${to.toISOString().slice(0, 10)}`);
    const mortality = records.reduce((sum, record) => sum + record.mortality, 0), feedKg = records.reduce((sum, record) => sum + record.feedKilograms, 0), expenseTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
    doc.font('Helvetica').fontSize(11).fillColor('#26392b').text(`Batches placed in period: ${batches.length}`);
    doc.text(`Daily records: ${records.length}    Mortality recorded: ${mortality}    Feed recorded: ${feedKg} kg`);
    doc.text(`Operational expenses: ${expenseTotal.toFixed(2)} (currency not specified)`);
    doc.moveDown().font('Helvetica-Bold').text('Batch activity'); doc.font('Helvetica').fontSize(9);
    for (const batch of batches) { const live = calculateMortality(batch.initialBirds, batch.cumulativeMortality); doc.text(`${batch.batchId} · ${batch.name} · ${batch.status} · ${live.liveBirds} current live birds · ${live.mortalityPercent}% mortality`); }
    doc.moveDown().fontSize(8).fillColor('#778077').text('Actual database records only. Currency is not specified. Contract settlement amounts are excluded.');
    doc.end();
  } catch (error) { next(error); }
});
export default router;
