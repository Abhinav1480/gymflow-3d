# Food scanner

The installed Android app supplies Expo Camera, GymFlowVision (ML Kit general image labels), the file cache and WebView. No API key or server photo upload is used. Plate mode looks at the full image and four overlapping regions. Scores belong to visual categories, never portion size, recipes, brand or nutritional accuracy. Search and correct each item before saving. Recipes and catalog foods are estimates. The original packaging is authoritative for allergy warnings.

Barcode lookup sends a code to Open Food Facts (ODbL). The result can load a product thumbnail from images.openfoodfacts.org. Confirmed products are retained in the existing local diary. A volume reference uses ml throughout the diary and is excluded from gram-based recipe construction. The legacy numeric portion field is named grams for storage compatibility. Check units against the original package, especially when product metadata is incomplete.

Label mode runs locally in a WebView with WebAssembly and DecompressionStream. English only. The user must check the text, choose a reference and supply any missing data. The OCR bridge receives no network permissions from the HTML policy. The scanner clears temporary JPEGs and does not store the input picture in the journal.

## Bundled components

mobile/src/wellness/ocrData.js contains base64 gzip of tesseract.js-core 6.1.2 (tesseract-core-lstm.wasm.js) and base64 of @tesseract.js-data/eng 1.0.0 (4.0.0_best_int/eng.traineddata.gz). Tesseract and English trained data use Apache 2.0, see adjacent OCR-LICENSE.txt. Sources at https://github.com/naptha/tesseract.js-core and https://github.com/tesseract-ocr/tessdata_fast.

English data packaging copyright Balearica and contributors (MIT).

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
