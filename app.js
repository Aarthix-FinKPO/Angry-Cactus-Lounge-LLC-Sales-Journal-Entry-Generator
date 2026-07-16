document.addEventListener('DOMContentLoaded', () => {
    const excelInput = document.getElementById('excel-file');
    const csvInput = document.getElementById('csv-file');
    
    const excelZone = document.getElementById('excel-zone');
    const csvZone = document.getElementById('csv-zone');
    
    const fileListContainer = document.getElementById('file-list-container');
    const fileList = document.getElementById('file-list');
    
    const checkExcel = document.getElementById('check-excel');
    const checkCsv = document.getElementById('check-csv');
    const checkDate = document.getElementById('check-date');
    const checkTax = document.getElementById('check-tax');
    const checkBalance = document.getElementById('check-balance');
    
    const valDate = document.getElementById('val-date');
    const valDebits = document.getElementById('val-debits');
    const valCredits = document.getElementById('val-credits');
    const valStatus = document.getElementById('val-status');
    
    const alertPanel = document.getElementById('alert-panel');
    const alertTitle = document.getElementById('alert-title');
    const alertMsg = document.getElementById('alert-msg');
    
    const downloadBtn = document.getElementById('download-btn');
    const clearBtn = document.getElementById('clear-btn');
    const ledgerBody = document.getElementById('ledger-body');
    const previewCard = document.getElementById('preview-card');
    
    let selectedExcelFiles = [];
    let selectedCsv = null;
    
    let consolidatedCsvContent = "";
    let grandTotalDebits = 0.0;
    let grandTotalCredits = 0.0;
    let processedDates = [];
    
    // Setup drag and drop for multiple Excel files
    setupDragDropExcel(excelZone, excelInput, (files) => {
        selectedExcelFiles = files;
        excelZone.classList.add('success');
        excelZone.querySelector('.upload-text').textContent = `${files.length} Sales Report(s) Selected`;
        setChecklistState(checkExcel, 'success', `Loaded ${files.length} report(s)`);
        clearBtn.disabled = false;
        processFilesIfReady();
    });
    
    // Setup drag and drop for CSV file
    setupDragDropCsv(csvZone, csvInput, (file) => {
        selectedCsv = file;
        csvZone.classList.add('success');
        csvZone.querySelector('.upload-text').textContent = file.name;
        setChecklistState(checkCsv, 'success');
        clearBtn.disabled = false;
        processFilesIfReady();
    });
    
    function setupDragDropExcel(zone, input, callback) {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.classList.add('dragover');
        });
        
        zone.addEventListener('dragleave', () => {
            zone.classList.remove('dragover');
        });
        
        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) {
                const files = Array.from(e.dataTransfer.files).filter(f => f.name.endsWith('.xlsx'));
                if (files.length > 0) {
                    input.files = e.dataTransfer.files;
                    callback(files);
                } else {
                    showError("Invalid File Type", "Please drop Excel files (.xlsx) only.");
                }
            }
        });
        
        input.addEventListener('change', () => {
            if (input.files.length > 0) {
                callback(Array.from(input.files));
            }
        });
    }
    
    function setupDragDropCsv(zone, input, callback) {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            zone.classList.add('dragover');
        });
        
        zone.addEventListener('dragleave', () => {
            zone.classList.remove('dragover');
        });
        
        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            zone.classList.remove('dragover');
            if (e.dataTransfer.files.length > 0) {
                const file = e.dataTransfer.files[0];
                if (file.name.endsWith('.csv')) {
                    input.files = e.dataTransfer.files;
                    callback(file);
                } else {
                    showError("Invalid File Type", "Please drop a CSV file (.csv) only.");
                }
            }
        });
        
        input.addEventListener('change', () => {
            if (input.files.length > 0) {
                callback(input.files[0]);
            }
        });
    }
    
    function setChecklistState(element, state, text = "") {
        element.className = `checklist-item active ${state}`;
        const icon = element.querySelector('.checklist-icon');
        if (state === 'success') {
            icon.textContent = '✓';
        } else if (state === 'error') {
            icon.textContent = '✗';
        } else if (state === 'warning') {
            icon.textContent = '⚠';
        } else {
            icon.textContent = '';
        }
        if (text) {
            const desc = element.querySelector('.checklist-desc');
            if (desc) desc.textContent = text;
        }
    }
    
    function resetStates() {
        setChecklistState(checkDate, '');
        setChecklistState(checkTax, '');
        setChecklistState(checkBalance, '');
        
        valDate.textContent = '—';
        valDebits.textContent = '$0.00';
        valCredits.textContent = '$0.00';
        valStatus.textContent = 'Awaiting files';
        valStatus.className = 'metric-value';
        
        alertPanel.style.display = 'none';
        downloadBtn.disabled = true;
        previewCard.style.display = 'none';
        ledgerBody.innerHTML = '';
        fileList.innerHTML = '';
        fileListContainer.style.display = 'none';
        
        consolidatedCsvContent = "";
        grandTotalDebits = 0.0;
        grandTotalCredits = 0.0;
        processedDates = [];
    }
    
    function showError(title, message) {
        alertTitle.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            ${title}
        `;
        alertMsg.textContent = message;
        alertPanel.style.display = 'block';
        valStatus.textContent = 'Failed';
        valStatus.className = 'metric-value balance-fail';
    }
    
    function parseDate(dateVal) {
        if (dateVal instanceof Date) return dateVal;
        let str = String(dateVal).trim();
        
        // yyyyMMdd (e.g. 20260624)
        if (/^\d{8}$/.test(str)) {
            let y = parseInt(str.substring(0, 4));
            let m = parseInt(str.substring(4, 6)) - 1;
            let d = parseInt(str.substring(6, 8));
            return new Date(y, m, d);
        }
        
        // YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
            let parts = str.split(' ')[0].split('-');
            return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        }
        
        // M/D/YYYY
        if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(str)) {
            let parts = str.split(' ')[0].split('/');
            return new Date(parseInt(parts[2]), parseInt(parts[0]) - 1, parseInt(parts[1]));
        }
        
        let parsed = Date.parse(str);
        if (!isNaN(parsed)) return new Date(parsed);
        
        throw new Error("Invalid date format: " + dateVal);
    }
    
    function getFloatVal(val) {
        if (val === null || val === undefined || val === '') return 0.0;
        let str = String(val).replace(/\$/g, '').replace(/,/g, '').trim();
        let parsed = parseFloat(str);
        return isNaN(parsed) ? 0.0 : parsed;
    }
    
    function formatAmount(val) {
        if (val === null || val === undefined || val === '') return "";
        let f = parseFloat(val);
        if (isNaN(f) || f === 0.0) return "";
        return f.toFixed(2);
    }
    
    function escapeCsv(val) {
        if (val === null || val === undefined) return '';
        let str = String(val);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            str = '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
    }
    
    function processFilesIfReady() {
        if (selectedExcelFiles.length === 0 || !selectedCsv) return;
        
        resetStates();
        fileListContainer.style.display = 'block';
        
        // Render empty list first
        selectedExcelFiles.forEach(file => {
            const item = document.createElement('div');
            item.className = 'file-item';
            item.id = `file-item-${file.name.replace(/\s+/g, '-')}`;
            item.innerHTML = `
                <span class="file-name">${file.name}</span>
                <span class="file-status warning">Reading...</span>
            `;
            fileList.appendChild(item);
        });
        
        // Create Promises to load Excel buffers
        const excelPromises = selectedExcelFiles.map(file => {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve({ name: file.name, buffer: e.target.result });
                reader.onerror = reject;
                reader.readAsArrayBuffer(file);
            });
        });
        
        // Promise to load CSV Text
        const csvPromise = new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(selectedCsv);
        });
        
        Promise.all([Promise.all(excelPromises), csvPromise])
            .then(([excelResults, csvText]) => {
                // Parse Deposits CSV
                let csvData;
                try {
                    let parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true });
                    csvData = parsed.data.map(row => {
                        let cleaned = {};
                        for (let k in row) {
                            cleaned[k.trim()] = row[k];
                        }
                        return cleaned;
                    });
                } catch (err) {
                    showError("CSV Parsing Error", "Failed to parse Deposits CSV: " + err.message);
                    setChecklistState(checkCsv, 'error');
                    return;
                }
                
                let allLedgers = [];
                let hasErrors = false;
                
                // Parse each Excel file
                for (let rIdx = 0; rIdx < excelResults.length; rIdx++) {
                    const result = excelResults[rIdx];
                    const fileItem = document.getElementById(`file-item-${result.name.replace(/\s+/g, '-')}`);
                    const statusBadge = fileItem.querySelector('.file-status');
                    
                    let workbook;
                    try {
                        workbook = XLSX.read(result.buffer, { type: 'array' });
                    } catch (err) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Excel Error';
                        showError("Excel Parsing Error", `File ${result.name} could not be parsed: ${err.message}`);
                        hasErrors = true;
                        break;
                    }
                    
                    // Parse Sales Date
                    if (!workbook.SheetNames.includes("Sales by day")) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Sheet';
                        showError("Missing Sheet", `File ${result.name} is missing 'Sales by day' sheet.`);
                        hasErrors = true;
                        break;
                    }
                    
                    const salesDaySheet = XLSX.utils.sheet_to_json(workbook.Sheets["Sales by day"], { header: 1 });
                    const headerRow = salesDaySheet[0];
                    let dateHeaderIndex = headerRow ? headerRow.indexOf("yyyyMMdd") : -1;
                    
                    if (dateHeaderIndex === -1) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Column';
                        showError("Missing Column", `File ${result.name} 'Sales by day' sheet is missing 'yyyyMMdd' column.`);
                        hasErrors = true;
                        break;
                    }
                    
                    let rawDateVal = salesDaySheet[1] ? salesDaySheet[1][dateHeaderIndex] : null;
                    if (!rawDateVal) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Date';
                        showError("Missing Date", `File ${result.name} contains no sales date in column 'yyyyMMdd'.`);
                        hasErrors = true;
                        break;
                    }
                    
                    let salesDate;
                    try {
                        salesDate = parseDate(rawDateVal);
                    } catch (err) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Invalid Date';
                        showError("Date Parsing Error", `File ${result.name} contains invalid date: ${rawDateVal}`);
                        hasErrors = true;
                        break;
                    }
                    
                    let dateStr = salesDate.getFullYear() + '-' + 
                                  String(salesDate.getMonth() + 1).padStart(2, '0') + '-' + 
                                  String(salesDate.getDate()).padStart(2, '0');
                    
                    // Check duplicate dates
                    if (processedDates.includes(dateStr)) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Duplicate Date';
                        showError("Duplicate Sales Date", `Multiple files map to the same sales date: ${dateStr}. Please remove duplicates.`);
                        hasErrors = true;
                        break;
                    }
                    processedDates.push(dateStr);
                    
                    let jNo = `Toast - ${String(salesDate.getMonth() + 1).padStart(2, '0')}.${String(salesDate.getDate()).padStart(2, '0')}.${salesDate.getFullYear()}`;
                    
                    // Match Deposits CSV row
                    let matchedRow = null;
                    const targetCSVFormats = [
                        `${salesDate.getMonth() + 1}/${salesDate.getDate()}/${salesDate.getFullYear()}`,
                        `${String(salesDate.getMonth() + 1).padStart(2, '0')}/${String(salesDate.getDate()).padStart(2, '0')}/${salesDate.getFullYear()}`,
                        dateStr
                    ];
                    
                    for (let row of csvData) {
                        let csvSalesDate = String(row["Sales Date(s)"]).trim();
                        try {
                            let parsedRowDate = parseDate(csvSalesDate);
                            if (parsedRowDate.getFullYear() === salesDate.getFullYear() &&
                                parsedRowDate.getMonth() === salesDate.getMonth() &&
                                parsedRowDate.getDate() === salesDate.getDate()) {
                                matchedRow = row;
                                break;
                            }
                        } catch (e) {
                            if (targetCSVFormats.includes(csvSalesDate)) {
                                matchedRow = row;
                                break;
                            }
                        }
                    }
                    
                    if (!matchedRow) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'CSV Mismatch';
                        showError("Deposits CSV Mismatch", `Could not find a deposits row in the CSV matching date: ${dateStr} from file ${result.name}`);
                        hasErrors = true;
                        break;
                    }
                    
                    let fees = getFloatVal(matchedRow["Fees"]);
                    let otherFees = getFloatVal(matchedRow["Other"]);
                    let netDeposit = getFloatVal(matchedRow["Net Deposits"]);
                    
                    // Parse Sales Categories
                    if (!workbook.SheetNames.includes("Sales category summary")) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Sheet';
                        showError("Missing Sheet", `File ${result.name} is missing 'Sales category summary' sheet.`);
                        hasErrors = true;
                        break;
                    }
                    const catSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Sales category summary"], { header: 1 });
                    let catHeader = catSheet[0];
                    let catColIdx = catHeader ? catHeader.indexOf("Sales category") : -1;
                    let netSalesColIdx = catHeader ? catHeader.indexOf("Net sales") : -1;
                    
                    if (catColIdx === -1 || netSalesColIdx === -1) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Invalid Columns';
                        showError("Invalid Columns", `File ${result.name} 'Sales category summary' is missing column 'Sales category' or 'Net sales'.`);
                        hasErrors = true;
                        break;
                    }
                    
                    let catSales = {};
                    let catError = null;
                    const knownCategories = [
                        "NA Beverage", "Liquor", "Beer", "Wine",
                        "Add-Ons & Consumable", "Axe Throwing Admission",
                        "Combo Experience", "No Sales Category Assigned",
                        "Non-Grat Svc Charges", "Rage Room Admission"
                    ];
                    
                    for (let r = 1; r < catSheet.length; r++) {
                        let row = catSheet[r];
                        if (!row || row.length === 0) continue;
                        let catName = String(row[catColIdx]).trim();
                        let netSalesVal = getFloatVal(row[netSalesColIdx]);
                        
                        if (catName.toLowerCase() === "total" || catName === "") continue;
                        if (knownCategories.includes(catName)) {
                            catSales[catName] = netSalesVal;
                        } else {
                            if (netSalesVal !== 0.0) {
                                catError = `Unrecognized category '${catName}' with sales $${netSalesVal.toFixed(2)}. Please clarify QBO mapping.`;
                                break;
                            }
                        }
                    }
                    
                    if (catError) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Unmapped Category';
                        showError("Unmapped Category", `File ${result.name}: ${catError}`);
                        hasErrors = true;
                        break;
                    }
                    
                    // Parse Taxes and Gratuity/Deferred from Revenue Summary
                    if (!workbook.SheetNames.includes("Revenue summary")) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Sheet';
                        showError("Missing Sheet", `File ${result.name} is missing 'Revenue summary' sheet.`);
                        hasErrors = true;
                        break;
                    }
                    
                    const revSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Revenue summary"], { header: 1 });
                    const revHeader = revSheet[0];
                    const revTaxColIdx = revHeader ? revHeader.indexOf("Tax amount") : -1;
                    const revGratColIdx = revHeader ? revHeader.indexOf("Gratuity") : -1;
                    const revGiftColIdx = revHeader ? revHeader.indexOf("Deferred (gift cards)") : -1;
                    const revPaidColIdx = revHeader ? revHeader.indexOf("Paid in total") : -1;
                    
                    if (revTaxColIdx === -1) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Invalid Revenue';
                        showError("Invalid Columns", `File ${result.name} 'Revenue summary' is missing column 'Tax amount'.`);
                        hasErrors = true;
                        break;
                    }
                    
                    let expectedTaxTotal = getFloatVal(revSheet[1] ? revSheet[1][revTaxColIdx] : 0.0);
                    let gratuityVal = revGratColIdx !== -1 ? getFloatVal(revSheet[1] ? revSheet[1][revGratColIdx] : 0.0) : 0.0;
                    let giftCardGiven = revGiftColIdx !== -1 ? getFloatVal(revSheet[1] ? revSheet[1][revGiftColIdx] : 0.0) : 0.0;
                    let paidInTotal = revPaidColIdx !== -1 ? getFloatVal(revSheet[1] ? revSheet[1][revPaidColIdx] : 0.0) : 0.0;
                    
                    // Parse Tax rate summary
                    if (!workbook.SheetNames.includes("Tax summary")) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Sheet';
                        showError("Missing Sheet", `File ${result.name} is missing 'Tax summary' sheet.`);
                        hasErrors = true;
                        break;
                    }
                    const taxSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Tax summary"], { header: 1 });
                    let taxHeader = taxSheet[0];
                    let taxRateColIdx = taxHeader ? taxHeader.indexOf("Tax rate") : -1;
                    let taxAmtColIdx = taxHeader ? taxHeader.indexOf("Tax amount") : -1;
                    
                    let calculatedTaxTotal = 0.0;
                    for (let r = 1; r < taxSheet.length; r++) {
                        let row = taxSheet[r];
                        if (!row || row.length === 0) continue;
                        let rateName = String(row[taxRateColIdx]).trim();
                        let taxAmtVal = getFloatVal(row[taxAmtColIdx]);
                        
                        if (rateName.toLowerCase() === "total" || rateName === "") continue;
                        calculatedTaxTotal += taxAmtVal;
                    }
                    calculatedTaxTotal = Math.round(calculatedTaxTotal * 100) / 100;
                    
                    if (Math.abs(expectedTaxTotal - calculatedTaxTotal) > 0.01) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Tax Check Fail';
                        showError("Tax Validation Failure", `File ${result.name}: Expected tax $${expectedTaxTotal.toFixed(2)} does not match calculated tax $${calculatedTaxTotal.toFixed(2)}.`);
                        hasErrors = true;
                        break;
                    }
                    
                    // Parse Tips
                    if (!workbook.SheetNames.includes("Tip summary")) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Sheet';
                        showError("Missing Sheet", `File ${result.name} is missing 'Tip summary' sheet.`);
                        hasErrors = true;
                        break;
                    }
                    const tipsSheet = XLSX.utils.sheet_to_json(workbook.Sheets["Tip summary"], { header: 1 });
                    const tipsHeader = tipsSheet[0];
                    const tipsTotalColIdx = tipsHeader ? tipsHeader.indexOf("Total tips") : -1;
                    let creditTips = tipsTotalColIdx !== -1 ? getFloatVal(tipsSheet[1] ? tipsSheet[1][tipsTotalColIdx] : 0.0) : 0.0;
                    
                    // Parse Payments Summary
                    if (!workbook.SheetNames.includes("Payments summary")) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Missing Sheet';
                        showError("Missing Sheet", `File ${result.name} is missing 'Payments summary' sheet.`);
                        hasErrors = true;
                        break;
                    }
                    const paySheet = XLSX.utils.sheet_to_json(workbook.Sheets["Payments summary"], { header: 1 });
                    let payHeader = paySheet[0];
                    let payTypeColIdx = payHeader ? payHeader.indexOf("Payment type") : -1;
                    let payTotalColIdx = payHeader ? payHeader.indexOf("Total") : -1;
                    
                    let cashTotal = 0.0;
                    let giftCardPayment = 0.0;
                    let otherPayment = 0.0;
                    
                    for (let r = 1; r < paySheet.length; r++) {
                        let row = paySheet[r];
                        if (!row || row.length === 0) continue;
                        let payType = String(row[payTypeColIdx]).trim();
                        let total = getFloatVal(row[payTotalColIdx]);
                        
                        if (payType.toLowerCase() === "total" || payType === "") continue;
                        
                        if (payType === "Cash") {
                            cashTotal = total;
                        } else if (payType === "Gift Card") {
                            giftCardPayment = total;
                        } else if (payType === "Other") {
                            otherPayment = total;
                        }
                    }
                    
                    // Map categories to amounts
                    let naBev = catSales["NA Beverage"] || 0.0;
                    let liquor = catSales["Liquor"] || 0.0;
                    let beer = catSales["Beer"] || 0.0;
                    let addons = catSales["Add-Ons & Consumable"] || 0.0;
                    let axe = catSales["Axe Throwing Admission"] || 0.0;
                    let combo = catSales["Combo Experience"] || 0.0;
                    let noCat = catSales["No Sales Category Assigned"] || 0.0;
                    let wine = catSales["Wine"] || 0.0;
                    let svcCharge = catSales["Non-Grat Svc Charges"] || 0.0;
                    let rage = catSales["Rage Room Admission"] || 0.0;

                    // Build 20 rows list
                    let dailyRows = [];
                    // Debits (0 to 5)
                    dailyRows.push({ acct: "Chase Bank (6283)", deb: netDeposit, cred: null, desc: "" });
                    dailyRows.push({ acct: "8800 General & Administrative Expense:Credit Card Merchant Fees", deb: fees + otherFees, cred: null, desc: "" });
                    dailyRows.push({ acct: "2350 Gratuity Payable", deb: gratuityVal, cred: null, desc: "" });
                    dailyRows.push({ acct: "1090 Undeposited Funds", deb: otherPayment, cred: null, desc: "" });
                    dailyRows.push({ acct: "Cash on Hand", deb: cashTotal, cred: null, desc: "" });
                    dailyRows.push({ acct: "2200 Gift Cards Payable", deb: giftCardPayment, cred: null, desc: "" });
                    // Credits (6 to 19)
                    dailyRows.push({ acct: "3000 Sales", deb: null, cred: noCat, desc: noCat !== 0.0 ? "No sales Category" : "open item" });
                    dailyRows.push({ acct: "3240 Sales:Sales - Beverage:N/A Beverages", deb: null, cred: naBev, desc: "" });
                    dailyRows.push({ acct: "3220 Sales:Sales - Beverage:Liquor", deb: null, cred: liquor, desc: "" });
                    dailyRows.push({ acct: "3210 Sales:Sales - Beverage:Beer", deb: null, cred: beer, desc: "" });
                    dailyRows.push({ acct: "3104 Sales:Sales - Experience:Add-Ons", deb: null, cred: addons, desc: "" });
                    dailyRows.push({ acct: "3102 Sales:Sales - Experience:Axe Throwing Admission", deb: null, cred: axe, desc: "" });
                    dailyRows.push({ acct: "3103 Sales:Sales - Experience:Combo Experience Revenue", deb: null, cred: combo, desc: "" });
                    dailyRows.push({ acct: "3230 Sales:Sales - Beverage:Wine", deb: null, cred: wine, desc: "" });
                    dailyRows.push({ acct: "3800 Non-Grat Svc Charges", deb: null, cred: svcCharge, desc: "" });
                    dailyRows.push({ acct: "3101 Sales:Sales - Experience:Rage Room Admission", deb: null, cred: rage, desc: "" });
                    dailyRows.push({ acct: "2300 Tips Payable", deb: null, cred: creditTips, desc: "" });
                    dailyRows.push({ acct: "2400 Sales Tax Payable", deb: null, cred: expectedTaxTotal, desc: "" });
                    dailyRows.push({ acct: "2200 Gift Cards Payable", deb: null, cred: giftCardGiven, desc: "" });
                    dailyRows.push({ acct: "Pre-Paid Orders", deb: null, cred: paidInTotal, desc: "" });
                    
                    // Verify daily balance
                    let dDeb = Math.round(dailyRows.reduce((sum, r) => sum + (r.deb || 0.0), 0.0) * 100) / 100;
                    let dCred = Math.round(dailyRows.reduce((sum, r) => sum + (r.cred || 0.0), 0.0) * 100) / 100;
                    
                    if (Math.abs(dDeb - dCred) > 0.01) {
                        statusBadge.className = 'file-status error';
                        statusBadge.textContent = 'Unbalanced';
                        showError("Journal Entry Unbalanced", `File ${result.name}: Debits ($${dDeb.toFixed(2)}) do not match Credits ($${dCred.toFixed(2)}).`);
                        hasErrors = true;
                        break;
                    }
                    
                    statusBadge.className = 'file-status success';
                    statusBadge.textContent = 'Balanced';
                    
                    allLedgers.push({
                        jNo: jNo,
                        dateStr: dateStr,
                        rows: dailyRows,
                        totalDeb: dDeb,
                        totalCred: dCred
                    });
                }
                
                if (hasErrors) {
                    return;
                }
                
                // If everything parsed successfully
                setChecklistState(checkDate, 'success', `Matched ${allLedgers.length} day(s)`);
                setChecklistState(checkTax, 'success', 'All tax crosschecks passed');
                setChecklistState(checkBalance, 'success', 'All days balanced');
                
                // Sort by date to maintain chronological order
                allLedgers.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
                
                // Calculate grand totals
                grandTotalDebits = allLedgers.reduce((sum, item) => sum + item.totalDeb, 0.0);
                grandTotalCredits = allLedgers.reduce((sum, item) => sum + item.totalCred, 0.0);
                
                valDate.textContent = allLedgers.length === 1 ? allLedgers[0].dateStr : `${allLedgers.length} Days`;
                valDebits.textContent = `$${grandTotalDebits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                valCredits.textContent = `$${grandTotalCredits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                
                valStatus.textContent = 'All Balanced';
                valStatus.className = 'metric-value balance-ok';
                
                // Assemble Consolidated CSV
                consolidatedCsvContent = ",,,,,,\n"; // empty row
                consolidatedCsvContent += "Journal no,Journal Date,Account name,DEBITS,CREDITS,DESCRIPTION\n";
                
                allLedgers.forEach(ledger => {
                    let dateParts = ledger.dateStr.split('-');
                    let formattedDate = `${parseInt(dateParts[1])}/${parseInt(dateParts[2])}/${dateParts[0]}`;
                    
                    ledger.rows.forEach((r, idx) => {
                        let j_no = ledger.jNo;
                        let j_date = idx === 0 ? formattedDate : "";
                        let acctName = r.acct;
                        
                        let isDebitNature = idx <= 5;
                        let debStr = "";
                        let credStr = "";
                        
                        if (isDebitNature) {
                            let val = r.deb;
                            debStr = (val !== null && val !== undefined && val !== 0.0) ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "$0.00";
                        } else {
                            let val = r.cred;
                            credStr = (val !== null && val !== undefined && val !== 0.0) ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "$0.00";
                        }
                        
                        consolidatedCsvContent += `${escapeCsv(j_no)},${escapeCsv(j_date)},${escapeCsv(acctName)},${escapeCsv(debStr)},${escapeCsv(credStr)},${escapeCsv(r.desc)}\n`;
                    });
                });
                
                // Total combined row at the bottom
                let grandDebStr = `$${grandTotalDebits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                let grandCredStr = `$${grandTotalCredits.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                consolidatedCsvContent += `,,,${escapeCsv(grandDebStr)},${escapeCsv(grandCredStr)},\n`;
                
                // Build combined Preview Table
                ledgerBody.innerHTML = '';
                
                // Header row
                let headerTr = document.createElement('tr');
                headerTr.className = 'header-row';
                headerTr.innerHTML = `
                    <th></th>
                    <th>Journal no</th>
                    <th>Journal date</th>
                    <th>Account name</th>
                    <th class="text-right">Debits</th>
                    <th class="text-right">Credits</th>
                    <th>Description</th>
                `;
                ledgerBody.appendChild(headerTr);
                
                // Add all days' details
                allLedgers.forEach(ledger => {
                    let dateParts = ledger.dateStr.split('-');
                    let formattedDate = `${parseInt(dateParts[1])}/${parseInt(dateParts[2])}/${dateParts[0]}`;
                    
                    ledger.rows.forEach((r, idx) => {
                        let tr = document.createElement('tr');
                        let formattedAcct = r.acct.replace('\n', '<br>');
                        
                        let isDebitNature = idx <= 5;
                        let debCol = "";
                        let credCol = "";
                        
                        if (isDebitNature) {
                            let val = r.deb;
                            debCol = (val !== null && val !== undefined && val !== 0.0) ? `$${val.toFixed(2)}` : "$0.00";
                        } else {
                            let val = r.cred;
                            credCol = (val !== null && val !== undefined && val !== 0.0) ? `$${val.toFixed(2)}` : "$0.00";
                        }
                        
                        tr.innerHTML = `
                            <td></td>
                            <td>${ledger.jNo}</td>
                            <td>${idx === 0 ? formattedDate : ''}</td>
                            <td>${formattedAcct}</td>
                            <td class="debit-amount">${debCol}</td>
                            <td class="credit-amount">${credCol}</td>
                            <td>${r.desc || ''}</td>
                        `;
                        ledgerBody.appendChild(tr);
                    });
                });
                
                // Grand Totals Row
                let totalsTr = document.createElement('tr');
                totalsTr.className = 'totals-row';
                totalsTr.innerHTML = `
                    <td></td>
                    <td></td>
                    <td></td>
                    <td>Grand Total</td>
                    <td class="debit-amount">$${grandTotalDebits.toFixed(2)}</td>
                    <td class="credit-amount">$${grandTotalCredits.toFixed(2)}</td>
                    <td></td>
                `;
                ledgerBody.appendChild(totalsTr);
                
                previewCard.style.display = 'block';
                downloadBtn.disabled = false;
            })
            .catch(err => {
                showError("Processing Error", "Failed to process files: " + err.message);
                console.error(err);
            });
    }
    
    // Download Consolidated CSV
    downloadBtn.addEventListener('click', () => {
        if (!consolidatedCsvContent) return;
        const blob = new Blob([consolidatedCsvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        
        let filenameSuffix = processedDates.length === 1 ? processedDates[0] : `${processedDates.length}_days`;
        
        link.setAttribute("href", url);
        link.setAttribute("download", `AngryCactus_QBO_Import_${filenameSuffix}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // Clear Files and Reset State
    clearBtn.addEventListener('click', () => {
        selectedExcelFiles = [];
        selectedCsv = null;
        excelInput.value = "";
        csvInput.value = "";
        
        excelZone.classList.remove('success');
        excelZone.querySelector('.upload-text').textContent = "Toast Daily Sales Summary";
        excelZone.querySelector('.upload-hint').textContent = "Drag & drop or click to select Excel reports (.xlsx)";
        
        csvZone.classList.remove('success');
        csvZone.querySelector('.upload-text').textContent = "Toast Deposits Report";
        csvZone.querySelector('.upload-hint').textContent = "Drag & drop or click to select Deposits CSV (.csv)";
        
        setChecklistState(checkExcel, '');
        setChecklistState(checkCsv, '');
        resetStates();
        
        clearBtn.disabled = true;
    });
});
