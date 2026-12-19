/**
 * Export of a patient's personal data as a PDF or ZIP, the patient's right of access under GDPR.
 *
 * <pre>
 * PatientController -&gt; PersonalDataExport         chooses the content and order
 *                        PdfWriter                draws text and images on A4 pages
 *                        Texts                    the words, in the patient's language
 *                        ExportFormatStrategy     packages the result as PDF or ZIP
 * </pre>
 *
 * <p>The file is built in memory and sent as a download. It is never stored, so no extra copy of the
 * patient's data is left on the server.
 */
package journal.api.export;
