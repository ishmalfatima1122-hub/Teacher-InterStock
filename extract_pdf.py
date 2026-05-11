from pypdf import PdfReader

pdf_path = r"d:\BCS-7C\FYP-Interstock\inter-stock-web\inter-stock-web\src\SRDS Finale.pdf"
reader = PdfReader(pdf_path)

# Extract all text from all pages
full_text = ""
for page_num, page in enumerate(reader.pages):
    text = page.extract_text()
    full_text += f"\n--- Page {page_num + 1} ---\n{text}"

print(full_text)
