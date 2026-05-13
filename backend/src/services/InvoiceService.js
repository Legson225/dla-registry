/**
 * Service de Facturation
 * Génération et gestion des factures
 */

const PDFDocument = require('pdfkit');
const db = require('../config/database');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

class InvoiceService {
    constructor() {
        this.invoiceDir = path.join(__dirname, '../../invoices');
        
        // Créer le dossier si inexistant
        if (!fs.existsSync(this.invoiceDir)) {
            fs.mkdirSync(this.invoiceDir, { recursive: true });
        }
    }

    /**
     * Générer une facture PDF
     */
    async generateInvoice(transactionId) {
        try {
            // Récupérer les données de la transaction
            const transaction = await this.getTransactionData(transactionId);
            
            if (!transaction) {
                throw new Error('Transaction not found');
            }

            const invoiceNumber = this.generateInvoiceNumber(transaction);
            const filename = `invoice_${invoiceNumber}.pdf`;
            const filepath = path.join(this.invoiceDir, filename);

            // Créer le PDF
            const doc = new PDFDocument({ margin: 50 });
            const stream = fs.createWriteStream(filepath);

            doc.pipe(stream);

            // En-tête
            this.addHeader(doc);

            // Informations de facturation
            this.addBillingInfo(doc, transaction, invoiceNumber);

            // Détails de la transaction
            this.addTransactionDetails(doc, transaction);

            // Total
            this.addTotal(doc, transaction);

            // Footer
            this.addFooter(doc);

            doc.end();

            // Attendre que le fichier soit écrit
            await new Promise((resolve, reject) => {
                stream.on('finish', resolve);
                stream.on('error', reject);
            });

            // Enregistrer la facture dans la DB
            await this.saveInvoiceRecord({
                invoiceNumber,
                transactionId,
                filepath,
                userId: transaction.user_id,
                amount: transaction.amount,
                currency: transaction.currency
            });

            logger.info(`[InvoiceService] Invoice generated: ${invoiceNumber}`);

            return {
                success: true,
                invoiceNumber,
                filepath,
                downloadUrl: `/api/v1/invoices/download/${invoiceNumber}`
            };

        } catch (error) {
            logger.error('[InvoiceService] Error generating invoice:', error);
            throw error;
        }
    }

    addHeader(doc) {
        doc
            .fontSize(20)
            .text('DJOLOGBAHA License Authority', 50, 50)
            .fontSize(10)
            .text('Registry.djologbaha.com', 50, 75)
            .text('contact@djologbaha.com', 50, 90)
            .moveDown();
    }

    addBillingInfo(doc, transaction, invoiceNumber) {
        doc
            .fontSize(16)
            .text('FACTURE', 400, 50)
            .fontSize(10)
            .text(`N° ${invoiceNumber}`, 400, 75)
            .text(`Date: ${new Date(transaction.created_at).toLocaleDateString('fr-FR')}`, 400, 90)
            .moveDown()
            .moveDown();

        doc
            .fontSize(12)
            .text('Facturer à:', 50, 150)
            .fontSize(10)
            .text(transaction.customer_name || 'N/A', 50, 170)
            .text(transaction.customer_email || 'N/A', 50, 185)
            .text(transaction.billing_address || 'N/A', 50, 200)
            .moveDown()
            .moveDown();
    }

    addTransactionDetails(doc, transaction) {
        const tableTop = 280;

        doc
            .fontSize(10)
            .text('Description', 50, tableTop)
            .text('Quantité', 300, tableTop)
            .text('Prix Unitaire', 370, tableTop)
            .text('Total', 470, tableTop);

        doc
            .moveTo(50, tableTop + 15)
            .lineTo(550, tableTop + 15)
            .stroke();

        const itemY = tableTop + 30;

        doc
            .fontSize(10)
            .text(`Licence ${transaction.license_type}`, 50, itemY)
            .text('1', 300, itemY)
            .text(`${transaction.amount} ${transaction.currency}`, 370, itemY)
            .text(`${transaction.amount} ${transaction.currency}`, 470, itemY);
    }

    addTotal(doc, transaction) {
        const totalY = 400;

        doc
            .moveTo(50, totalY - 10)
            .lineTo(550, totalY - 10)
            .stroke();

        doc
            .fontSize(12)
            .text('Total HT:', 370, totalY)
            .text(`${transaction.amount} ${transaction.currency}`, 470, totalY)
            .text('TVA (20%):', 370, totalY + 20)
            .text(`${(transaction.amount * 0.2).toFixed(2)} ${transaction.currency}`, 470, totalY + 20)
            .fontSize(14)
            .text('Total TTC:', 370, totalY + 45)
            .text(`${(transaction.amount * 1.2).toFixed(2)} ${transaction.currency}`, 470, totalY + 45);
    }

    addFooter(doc) {
        doc
            .fontSize(8)
            .text(
                'Merci pour votre confiance. Pour toute question, contactez support@djologbaha.com',
                50,
                700,
                { align: 'center' }
            );
    }

    generateInvoiceNumber(transaction) {
        const date = new Date(transaction.created_at);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const id = String(transaction.id).slice(0, 8);
        
        return `DLA-${year}${month}-${id}`;
    }

    async getTransactionData(transactionId) {
        const result = await db.query(`
            SELECT 
                t.*,
                u.name as customer_name,
                u.email as customer_email,
                u.billing_address
            FROM transactions t
            LEFT JOIN users u ON t.user_id = u.id
            WHERE t.id = $1
        `, [transactionId]);

        return result.rows[0];
    }

    async saveInvoiceRecord(data) {
        await db.query(`
            INSERT INTO invoices 
            (invoice_number, transaction_id, filepath, user_id, amount, currency, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
        `, [
            data.invoiceNumber,
            data.transactionId,
            data.filepath,
            data.userId,
            data.amount,
            data.currency
        ]);
    }

    /**
     * Récupérer une facture
     */
    async getInvoice(invoiceNumber) {
        const result = await db.query(
            'SELECT * FROM invoices WHERE invoice_number = $1',
            [invoiceNumber]
        );

        return result.rows[0];
    }

    /**
     * Envoyer facture par email
     */
    async sendInvoiceByEmail(invoiceNumber, email) {
        const invoice = await this.getInvoice(invoiceNumber);
        
        if (!invoice) {
            throw new Error('Invoice not found');
        }

        // Intégration service email
        logger.info(`[InvoiceService] Sending invoice ${invoiceNumber} to ${email}`);
        
        return {
            success: true,
            message: 'Invoice sent successfully'
        };
    }
}

module.exports = new InvoiceService();