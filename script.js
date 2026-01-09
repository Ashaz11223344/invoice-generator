// Invoice Generator Application
class InvoiceGenerator {
    constructor() {
        this.invoiceData = this.getDefaultInvoiceData();
        this.currentInvoiceNumber = 1001;
        this.logoData = null;
        this.zoomLevel = 1;
        
        // Cropper properties
        this.cropper = {
            modal: null,
            image: null,
            box: null,
            isDragging: false,
            dragStart: { x: 0, y: 0 },
            cropBox: { x: 0, y: 0, width: 200, height: 200 },
            scale: 1,
            naturalSize: { width: 0, height: 0 },
            displaySize: { width: 0, height: 0 }
        };
        
        this.initializeApp();
    }

    // Initialize the application
    initializeApp() {
        this.cacheElements();
        this.bindEvents();
        this.setupDefaults();
        this.updateInvoiceNumber();
        this.renderInvoice();
        this.updateTotals();
    }

    // Cache DOM elements
    cacheElements() {
        // Form elements
        this.elements = {
            // Company details
            companyName: document.getElementById('companyName'),
            companyAddress: document.getElementById('companyAddress'),
            gstNumber: document.getElementById('gstNumber'),
            
            // Client details
            clientName: document.getElementById('clientName'),
            clientAddress: document.getElementById('clientAddress'),
            
            // Invoice details
            invoiceNumber: document.getElementById('invoiceNumber'),
            invoiceDate: document.getElementById('invoiceDate'),
            dueDate: document.getElementById('dueDate'),
            currency: document.getElementById('currency'),
            invoiceStatus: document.getElementById('invoiceStatus'),
            taxRate: document.getElementById('taxRate'),
            taxRateDisplay: document.getElementById('taxRateDisplay'),
            
            // Items
            itemsList: document.getElementById('itemsList'),
            addItem: document.getElementById('addItem'),
            
            // Totals
            subtotal: document.getElementById('subtotal'),
            taxAmount: document.getElementById('taxAmount'),
            grandTotal: document.getElementById('grandTotal'),
            
            // Footer
            notes: document.getElementById('notes'),
            signature: document.getElementById('signature'),
            
            // Logo
            logoUpload: document.getElementById('logoUpload'),
            logoPreview: document.getElementById('logoPreview'),
            cropLogo: document.getElementById('cropLogo'),
            removeLogo: document.getElementById('removeLogo'),
            
            // JSON controls
            exportJSON: document.getElementById('exportJSON'),
            importJSON: document.getElementById('importJSON'),
            jsonFileInput: document.getElementById('jsonFileInput'),
            resetForm: document.getElementById('resetForm'),
            
            // PDF Export
            exportPDF: document.getElementById('exportPDF'),
            
            // Template controls
            saveTemplate: document.getElementById('saveTemplate'),
            loadTemplate: document.getElementById('loadTemplate'),
            
            // Preview controls
            printPreview: document.getElementById('printPreview'),
            fullscreenPreview: document.getElementById('fullscreenPreview'),
            zoomIn: document.getElementById('zoomIn'),
            zoomOut: document.getElementById('zoomOut'),
            zoomLevel: document.getElementById('zoomLevel'),
            
            // Preview container
            invoicePreview: document.getElementById('invoicePreview'),
            
            // Canvas
            imageCanvas: document.getElementById('imageCanvas')
        };
    }

    // Bind event listeners
    bindEvents() {
        // Form input events
        const formInputs = [
            'companyName', 'companyAddress', 'gstNumber',
            'clientName', 'clientAddress', 'invoiceDate',
            'dueDate', 'currency', 'invoiceStatus', 'taxRate',
            'notes', 'signature'
        ];
        
        formInputs.forEach(input => {
            this.elements[input].addEventListener('input', () => this.updateInvoice());
        });
        
        this.elements.taxRate.addEventListener('change', () => {
            this.elements.taxRateDisplay.textContent = this.elements.taxRate.value;
            this.updateTotals();
        });

        // Items
        this.elements.addItem.addEventListener('click', () => this.addNewItem());

        // Logo handling
        this.elements.logoUpload.addEventListener('change', (e) => this.handleLogoUpload(e));
        this.elements.cropLogo.addEventListener('click', () => this.openCropper());
        this.elements.removeLogo.addEventListener('click', () => this.removeLogo());

        // JSON handling
        this.elements.exportJSON.addEventListener('click', () => this.exportJSON());
        this.elements.importJSON.addEventListener('click', () => this.elements.jsonFileInput.click());
        this.elements.jsonFileInput.addEventListener('change', (e) => this.importJSON(e));
        this.elements.resetForm.addEventListener('click', () => this.resetForm());

        // PDF Export
        this.elements.exportPDF.addEventListener('click', () => this.exportPDF());

        // Template handling
        this.elements.saveTemplate.addEventListener('click', () => this.saveTemplate());
        this.elements.loadTemplate.addEventListener('click', () => this.loadTemplate());

        // Preview controls
        this.elements.printPreview.addEventListener('click', () => window.print());
        this.elements.fullscreenPreview.addEventListener('click', () => this.toggleFullscreen());
        this.elements.zoomIn.addEventListener('click', () => this.zoomPreview(0.1));
        this.elements.zoomOut.addEventListener('click', () => this.zoomPreview(-0.1));

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    // Setup default values
    setupDefaults() {
        // Set default dates
        const today = new Date();
        const dueDate = new Date(today);
        dueDate.setDate(today.getDate() + 30);
        
        this.elements.invoiceDate.value = today.toISOString().split('T')[0];
        this.elements.dueDate.value = dueDate.toISOString().split('T')[0];
        
        // Add initial item
        this.addNewItem();
    }

    // Get default invoice data structure
    getDefaultInvoiceData() {
        return {
            company: {
                name: '',
                address: '',
                gst: ''
            },
            client: {
                name: '',
                address: ''
            },
            invoice: {
                number: '',
                date: '',
                dueDate: '',
                currency: 'USD',
                status: 'unpaid',
                taxRate: 18
            },
            items: [],
            totals: {
                subtotal: 0,
                tax: 0,
                grandTotal: 0
            },
            footer: {
                notes: '',
                signature: ''
            }
        };
    }

    // Update invoice number
    updateInvoiceNumber() {
        const storedNumber = localStorage.getItem('lastInvoiceNumber');
        if (storedNumber) {
            this.currentInvoiceNumber = parseInt(storedNumber) + 1;
        }
        
        const invoiceNumber = `INV-${new Date().getFullYear()}-${this.currentInvoiceNumber.toString().padStart(4, '0')}`;
        this.elements.invoiceNumber.value = invoiceNumber;
        this.invoiceData.invoice.number = invoiceNumber;
    }

    // Add new item row
    addNewItem() {
        const itemId = Date.now();
        const itemRow = document.createElement('div');
        itemRow.className = 'item-row';
        itemRow.dataset.id = itemId;
        
        itemRow.innerHTML = `
            <div class="item-col item-name">
                <input type="text" class="item-name-input" placeholder="Item description" value="">
            </div>
            <div class="item-col item-quantity">
                <input type="number" class="item-quantity-input" placeholder="1" value="1" min="1">
            </div>
            <div class="item-col item-price">
                <input type="number" class="item-price-input" placeholder="0.00" value="0" min="0" step="0.01">
            </div>
            <div class="item-col item-total">
                <span class="item-total-display">$0.00</span>
            </div>
            <div class="item-col item-actions">
                <button type="button" class="delete-item" title="Delete item">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        this.elements.itemsList.appendChild(itemRow);
        
        // Add event listeners to new item inputs
        const inputs = itemRow.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', () => {
                this.updateItemTotal(itemId);
                this.updateTotals();
            });
        });
        
        // Add delete button event
        itemRow.querySelector('.delete-item').addEventListener('click', () => {
            itemRow.remove();
            this.updateTotals();
        });
        
        // Add to invoice data
        this.invoiceData.items.push({
            id: itemId,
            name: '',
            quantity: 1,
            price: 0,
            total: 0
        });
        
        this.updateItemTotal(itemId);
    }

    // Update item total calculation
    updateItemTotal(itemId) {
        const itemRow = document.querySelector(`.item-row[data-id="${itemId}"]`);
        if (!itemRow) return;
        
        const quantity = parseFloat(itemRow.querySelector('.item-quantity-input').value) || 0;
        const price = parseFloat(itemRow.querySelector('.item-price-input').value) || 0;
        const total = quantity * price;
        
        // Update display
        const currency = this.elements.currency.value;
        itemRow.querySelector('.item-total-display').textContent = 
            this.formatCurrency(total, currency);
        
        // Update invoice data
        const itemIndex = this.invoiceData.items.findIndex(item => item.id == itemId);
        if (itemIndex > -1) {
            this.invoiceData.items[itemIndex] = {
                ...this.invoiceData.items[itemIndex],
                name: itemRow.querySelector('.item-name-input').value,
                quantity: quantity,
                price: price,
                total: total
            };
        }
    }

    // Update all totals
    updateTotals() {
        let subtotal = 0;
        
        // Calculate subtotal from items
        this.invoiceData.items.forEach(item => {
            subtotal += item.total || 0;
        });
        
        // Calculate tax
        const taxRate = parseFloat(this.elements.taxRate.value) || 0;
        const tax = subtotal * (taxRate / 100);
        
        // Calculate grand total
        const grandTotal = subtotal + tax;
        
        // Update display
        const currency = this.elements.currency.value;
        this.elements.subtotal.textContent = this.formatCurrency(subtotal, currency);
        this.elements.taxAmount.textContent = this.formatCurrency(tax, currency);
        this.elements.grandTotal.textContent = this.formatCurrency(grandTotal, currency);
        
        // Update invoice data
        this.invoiceData.totals = {
            subtotal: subtotal,
            tax: tax,
            grandTotal: grandTotal
        };
        
        // Update tax rate display
        this.elements.taxRateDisplay.textContent = taxRate;
    }

    // Update invoice data from form
    updateInvoice() {
        // Update company details
        this.invoiceData.company = {
            name: this.elements.companyName.value,
            address: this.elements.companyAddress.value,
            gst: this.elements.gstNumber.value
        };
        
        // Update client details
        this.invoiceData.client = {
            name: this.elements.clientName.value,
            address: this.elements.clientAddress.value
        };
        
        // Update invoice details
        this.invoiceData.invoice = {
            number: this.elements.invoiceNumber.value,
            date: this.elements.invoiceDate.value,
            dueDate: this.elements.dueDate.value,
            currency: this.elements.currency.value,
            status: this.elements.invoiceStatus.value,
            taxRate: parseFloat(this.elements.taxRate.value) || 0
        };
        
        // Update footer
        this.invoiceData.footer = {
            notes: this.elements.notes.value,
            signature: this.elements.signature.value
        };
        
        // Render updated invoice
        this.renderInvoice();
    }

    // Render invoice preview
// Replace the renderInvoice() method with this fixed version:
renderInvoice() {
    const invoice = this.invoiceData;
    const currencySymbol = this.getCurrencySymbol(invoice.invoice.currency);
    
    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };
    
    // Generate items HTML - FIXED: using item.name from this.invoiceData.items
    const itemsHTML = this.invoiceData.items.map(item => `
        <tr>
            <td>${item.name || 'Item description'}</td>
            <td class="text-center">${item.quantity || 1}</td>
            <td class="text-right">${this.formatCurrency(item.price || 0, invoice.invoice.currency, false)}</td>
            <td class="text-right">${this.formatCurrency(item.total || 0, invoice.invoice.currency, false)}</td>
        </tr>
    `).join('');
    
    // Status badge
    const statusBadge = {
        unpaid: '<span class="invoice-status status-unpaid">Unpaid</span>',
        paid: '<span class="invoice-status status-paid">Paid</span>',
        overdue: '<span class="invoice-status status-overdue">Overdue</span>'
    }[invoice.invoice.status] || '';
    
    const html = `
        <div class="invoice-header">
            <div class="invoice-logo">
                ${this.logoData ? `<img src="${this.logoData}" alt="Company Logo">` : `
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-building" style="font-size: 48px; color: #666;"></i>
                        <div>
                            <h2 style="margin: 0; color: #333;">${invoice.company.name || 'Company Name'}</h2>
                            <p style="margin: 4px 0; color: #666;">Professional Invoicing</p>
                        </div>
                    </div>
                `}
            </div>
            <div class="invoice-meta">
                <h1 class="invoice-title">INVOICE</h1>
                <p class="invoice-number"><strong>Invoice #:</strong> ${invoice.invoice.number}</p>
                <div class="invoice-dates">
                    <p><strong>Invoice Date:</strong> ${formatDate(invoice.invoice.date)}</p>
                    <p><strong>Due Date:</strong> ${formatDate(invoice.invoice.dueDate)}</p>
                </div>
                ${statusBadge}
            </div>
        </div>
        
        <div class="invoice-body">
            <div class="billing-info">
                <h3>Billed From</h3>
                <p><strong>${invoice.company.name || 'Company Name'}</strong></p>
                ${invoice.company.address ? `<p>${invoice.company.address.replace(/\n/g, '<br>')}</p>` : ''}
                ${invoice.company.gst ? `<p><strong>GST:</strong> ${invoice.company.gst}</p>` : ''}
            </div>
            <div class="shipping-info">
                <h3>Billed To</h3>
                <p><strong>${invoice.client.name || 'Client Name'}</strong></p>
                ${invoice.client.address ? `<p>${invoice.client.address.replace(/\n/g, '<br>')}</p>` : ''}
            </div>
        </div>
        
        <table class="items-table">
            <thead>
                <tr>
                    <th>Description</th>
                    <th class="text-center">Quantity</th>
                    <th class="text-right">Unit Price</th>
                    <th class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                ${itemsHTML}
            </tbody>
        </table>
        
        <div class="totals-section">
            <div class="totals-row">
                <span>Subtotal:</span>
                <span>${this.formatCurrency(invoice.totals.subtotal || 0, invoice.invoice.currency, false)}</span>
            </div>
            <div class="totals-row">
                <span>Tax (${invoice.invoice.taxRate}%):</span>
                <span>${this.formatCurrency(invoice.totals.tax || 0, invoice.invoice.currency, false)}</span>
            </div>
            <div class="totals-row grand-total">
                <span>Grand Total:</span>
                <span>${this.formatCurrency(invoice.totals.grandTotal || 0, invoice.invoice.currency, false)}</span>
            </div>
        </div>
        
        <div class="invoice-footer">
            <div class="notes-section">
                <h4>Notes</h4>
                <p>${invoice.footer.notes || 'Thank you for your business. Please make payment within 30 days.'}</p>
            </div>
            <div class="signature-section">
                <h4>Authorized Signature</h4>
                <div class="signature-box">
                    <p>${invoice.footer.signature || '______________________'}</p>
                    <p>Authorized Signatory</p>
                </div>
            </div>
        </div>
    `;
    
    this.elements.invoicePreview.innerHTML = html;
    this.applyPreviewZoom();
}

// Also update the addNewItem() method to initialize with empty string name:
addNewItem() {
    const itemId = Date.now();
    const itemRow = document.createElement('div');
    itemRow.className = 'item-row';
    itemRow.dataset.id = itemId;
    
    itemRow.innerHTML = `
        <div class="item-col item-name">
            <input type="text" class="item-name-input" placeholder="Item description" value="">
        </div>
        <div class="item-col item-quantity">
            <input type="number" class="item-quantity-input" placeholder="1" value="1" min="1">
        </div>
        <div class="item-col item-price">
            <input type="number" class="item-price-input" placeholder="0.00" value="0" min="0" step="0.01">
        </div>
        <div class="item-col item-total">
            <span class="item-total-display">$0.00</span>
        </div>
        <div class="item-col item-actions">
            <button type="button" class="delete-item" title="Delete item">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    this.elements.itemsList.appendChild(itemRow);
    
    // Add event listeners to new item inputs
    const nameInput = itemRow.querySelector('.item-name-input');
    const quantityInput = itemRow.querySelector('.item-quantity-input');
    const priceInput = itemRow.querySelector('.item-price-input');
    
    const updateHandler = () => {
        this.updateItemTotal(itemId);
        this.updateTotals();
    };
    
    nameInput.addEventListener('input', updateHandler);
    quantityInput.addEventListener('input', updateHandler);
    priceInput.addEventListener('input', updateHandler);
    
    // Add delete button event
    itemRow.querySelector('.delete-item').addEventListener('click', () => {
        // Remove from invoice data
        const itemIndex = this.invoiceData.items.findIndex(item => item.id === itemId);
        if (itemIndex > -1) {
            this.invoiceData.items.splice(itemIndex, 1);
        }
        itemRow.remove();
        this.updateTotals();
        this.renderInvoice(); // Re-render after deletion
    });
    
    // Add to invoice data - FIXED: initialize with empty string name
    this.invoiceData.items.push({
        id: itemId,
        name: '',
        quantity: 1,
        price: 0,
        total: 0
    });
    
    this.updateItemTotal(itemId);
}

// Update the updateItemTotal() method to ensure item name is saved:
updateItemTotal(itemId) {
    const itemRow = document.querySelector(`.item-row[data-id="${itemId}"]`);
    if (!itemRow) return;
    
    const quantity = parseFloat(itemRow.querySelector('.item-quantity-input').value) || 0;
    const price = parseFloat(itemRow.querySelector('.item-price-input').value) || 0;
    const total = quantity * price;
    const name = itemRow.querySelector('.item-name-input').value || '';
    
    // Update display
    const currency = this.elements.currency.value;
    itemRow.querySelector('.item-total-display').textContent = 
        this.formatCurrency(total, currency);
    
    // Update invoice data - FIXED: ensure name is saved
    const itemIndex = this.invoiceData.items.findIndex(item => item.id == itemId);
    if (itemIndex > -1) {
        this.invoiceData.items[itemIndex] = {
            ...this.invoiceData.items[itemIndex],
            name: name,
            quantity: quantity,
            price: price,
            total: total
        };
    }
    
    // Trigger invoice update to refresh preview
    this.updateInvoice();
}

    // Handle logo upload
    handleLogoUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        if (!file.type.match('image.*')) {
            alert('Please upload an image file');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            this.logoData = e.target.result;
            this.updateLogoPreview();
            this.elements.cropLogo.disabled = false;
            this.elements.removeLogo.disabled = false;
            this.renderInvoice();
        };
        reader.readAsDataURL(file);
    }

    // Update logo preview
    updateLogoPreview() {
        if (!this.logoData) {
            this.elements.logoPreview.innerHTML = `
                <i class="fas fa-building fa-3x"></i>
                <span>Company Logo</span>
            `;
            return;
        }
        
        const img = document.createElement('img');
        img.src = this.logoData;
        img.onload = () => {
            this.elements.logoPreview.innerHTML = '';
            this.elements.logoPreview.appendChild(img);
            this.elements.cropLogo.disabled = false;
            this.elements.removeLogo.disabled = false;
        };
        img.onerror = () => {
            console.error('Failed to load logo image');
        };
    }

    // Open Cropper Modal
    openCropper() {
        if (!this.logoData) {
            alert('Please upload a logo first');
            return;
        }
        
        this.createCropperModal();
    }

    // Create Cropper Modal
    createCropperModal() {
        // Remove existing modal if present
        if (this.cropper.modal) {
            document.body.removeChild(this.cropper.modal);
        }
        
        this.cropper.modal = document.createElement('div');
        this.cropper.modal.className = 'cropper-modal';
        this.cropper.modal.innerHTML = `
            <div class="cropper-container">
                <div class="cropper-header">
                    <h3>Crop Logo (1:1 Square)</h3>
                    <button class="btn-icon close-cropper" title="Close">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="cropper-content">
                    <div class="image-container">
                        <img id="cropperImage" alt="Logo to crop">
                        <div class="crop-box" id="cropBox"></div>
                    </div>
                    <div class="cropper-controls">
                        <div class="crop-instructions">
                            <i class="fas fa-arrows-alt"></i>
                            <span>Drag the square to select area</span>
                        </div>
                        <div class="crop-actions">
                            <button class="btn-secondary cancel-crop">Cancel</button>
                            <button class="btn-primary apply-crop">Apply Crop</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(this.cropper.modal);
        
        // Cache elements
        this.cropper.image = document.getElementById('cropperImage');
        this.cropper.box = document.getElementById('cropBox');
        
        // Load and setup image
        this.loadImageForCropping();
        
        // Bind events
        document.querySelector('.close-cropper').addEventListener('click', () => this.closeCropper());
        document.querySelector('.cancel-crop').addEventListener('click', () => this.closeCropper());
        document.querySelector('.apply-crop').addEventListener('click', () => this.applyCrop());
        
        // Initialize drag events
        this.initCropBoxDrag();
    }

    // Load Image for Cropping
    loadImageForCropping() {
        const img = new Image();
        img.onload = () => {
            this.cropper.naturalSize = { width: img.width, height: img.height };
            this.cropper.image.src = this.logoData;
            this.setupCropper(img.width, img.height);
        };
        img.onerror = () => {
            alert('Error loading image for cropping');
            this.closeCropper();
        };
        img.src = this.logoData;
    }

    // Setup Cropper Dimensions
    setupCropper(originalWidth, originalHeight) {
        const container = this.cropper.image.parentElement;
        const maxWidth = 600;
        const maxHeight = 400;
        
        // Calculate display dimensions maintaining aspect ratio
        let displayWidth = originalWidth;
        let displayHeight = originalHeight;
        
        // Scale down if too large
        if (displayWidth > maxWidth) {
            displayHeight = (displayHeight * maxWidth) / displayWidth;
            displayWidth = maxWidth;
        }
        if (displayHeight > maxHeight) {
            displayWidth = (displayWidth * maxHeight) / displayHeight;
            displayHeight = maxHeight;
        }
        
        // Set image dimensions
        this.cropper.image.style.width = `${displayWidth}px`;
        this.cropper.image.style.height = `${displayHeight}px`;
        
        // Calculate scale factor
        this.cropper.scale = originalWidth / displayWidth;
        this.cropper.displaySize = { width: displayWidth, height: displayHeight };
        
        // Set crop box size (200px square or smaller if image is small)
        const boxSize = Math.min(200, displayWidth, displayHeight);
        this.cropper.cropBox.width = boxSize;
        this.cropper.cropBox.height = boxSize;
        
        // Center crop box initially
        const centerX = Math.max(0, (displayWidth - boxSize) / 2);
        const centerY = Math.max(0, (displayHeight - boxSize) / 2);
        
        this.cropper.cropBox.x = centerX;
        this.cropper.cropBox.y = centerY;
        
        // Update crop box style
        this.updateCropBoxStyle();
    }

    // Update Crop Box Style
    updateCropBoxStyle() {
        const box = this.cropper.box;
        const crop = this.cropper.cropBox;
        
        if (box && crop) {
            box.style.width = `${crop.width}px`;
            box.style.height = `${crop.height}px`;
            box.style.left = `${crop.x}px`;
            box.style.top = `${crop.y}px`;
        }
    }

    // Initialize Crop Box Drag
    initCropBoxDrag() {
        const box = this.cropper.box;
        if (!box) return;
        
        box.addEventListener('mousedown', (e) => {
            e.preventDefault();
            this.startCropDrag(e);
        });
        
        box.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (e.touches.length === 1) {
                this.startCropDrag(e.touches[0]);
            }
        });
    }

    // Start Crop Drag
    startCropDrag(e) {
        this.cropper.isDragging = true;
        const container = this.cropper.image.parentElement;
        const rect = container.getBoundingClientRect();
        
        this.cropper.dragStart = {
            x: e.clientX - rect.left - this.cropper.cropBox.x,
            y: e.clientY - rect.top - this.cropper.cropBox.y
        };
        
        const moveHandler = (moveEvent) => {
            if (!this.cropper.isDragging) return;
            this.dragCropBox(moveEvent);
        };
        
        const touchMoveHandler = (touchEvent) => {
            if (!this.cropper.isDragging || touchEvent.touches.length !== 1) return;
            this.dragCropBox(touchEvent.touches[0]);
        };
        
        const endHandler = () => {
            this.cropper.isDragging = false;
            document.removeEventListener('mousemove', moveHandler);
            document.removeEventListener('touchmove', touchMoveHandler);
            document.removeEventListener('mouseup', endHandler);
            document.removeEventListener('touchend', endHandler);
        };
        
        document.addEventListener('mousemove', moveHandler);
        document.addEventListener('touchmove', touchMoveHandler, { passive: false });
        document.addEventListener('mouseup', endHandler);
        document.addEventListener('touchend', endHandler);
    }

dragCropBox(e) {
    const container = this.cropper.image.parentElement;
    const image = this.cropper.image;

    const containerRect = container.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();

    const cropBox = this.cropper.cropBox;

    // Mouse position relative to container
    let x = e.clientX - containerRect.left - this.cropper.dragStart.x;
    let y = e.clientY - containerRect.top - this.cropper.dragStart.y;

    // Image boundaries relative to container
    const minX = imageRect.left - containerRect.left;
    const minY = imageRect.top - containerRect.top;

    const maxX = minX + imageRect.width - cropBox.width;
    const maxY = minY + imageRect.height - cropBox.height;

    // Clamp correctly
    x = Math.max(minX, Math.min(x, maxX));
    y = Math.max(minY, Math.min(y, maxY));

    // Update crop box
    cropBox.x = x;
    cropBox.y = y;

    this.updateCropBoxStyle();
}


applyCrop() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
        const imageEl = this.cropper.image;
        const container = imageEl.parentElement;

        const imageRect = imageEl.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        const scale = this.cropper.scale;

        // Crop box position relative to IMAGE (not container)
        const cropX =
            (this.cropper.cropBox.x - (imageRect.left - containerRect.left)) * scale;

        const cropY =
            (this.cropper.cropBox.y - (imageRect.top - containerRect.top)) * scale;

        const cropSize = this.cropper.cropBox.width * scale;

        // Safety clamp
        const safeX = Math.max(0, Math.min(cropX, img.width - cropSize));
        const safeY = Math.max(0, Math.min(cropY, img.height - cropSize));

        canvas.width = cropSize;
        canvas.height = cropSize;

        ctx.drawImage(
            img,
            safeX,
            safeY,
            cropSize,
            cropSize,
            0,
            0,
            cropSize,
            cropSize
        );

        this.logoData = canvas.toDataURL('image/png');

        this.updateLogoPreview();
        this.renderInvoice();
        this.closeCropper();
    };

    img.src = this.logoData;
}


    // Close Cropper
    closeCropper() {
        if (this.cropper.modal && this.cropper.modal.parentNode) {
            document.body.removeChild(this.cropper.modal);
            // Reset cropper state
            this.cropper.modal = null;
            this.cropper.image = null;
            this.cropper.box = null;
            this.cropper.isDragging = false;
        }
    }

    // Remove logo
    removeLogo() {
        this.logoData = null;
        this.elements.logoPreview.innerHTML = `
            <i class="fas fa-building fa-3x"></i>
            <span>Company Logo</span>
        `;
        this.elements.cropLogo.disabled = true;
        this.elements.removeLogo.disabled = true;
        this.elements.logoUpload.value = '';
        this.renderInvoice();
    }

    // Export JSON
    exportJSON() {
        const data = {
            ...this.invoiceData,
            logo: this.logoData,
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `invoice_${this.invoiceData.invoice.number}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }

    // Import JSON
    importJSON(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                this.loadInvoiceData(data);
                event.target.value = '';
            } catch (error) {
                alert('Error loading JSON file. Please check the format.');
            }
        };
        reader.readAsText(file);
    }

    // Load invoice data from JSON
    loadInvoiceData(data) {
        // Load basic data
        if (data.company) {
            this.elements.companyName.value = data.company.name || '';
            this.elements.companyAddress.value = data.company.address || '';
            this.elements.gstNumber.value = data.company.gst || '';
        }
        
        if (data.client) {
            this.elements.clientName.value = data.client.name || '';
            this.elements.clientAddress.value = data.client.address || '';
        }
        
        if (data.invoice) {
            this.elements.invoiceNumber.value = data.invoice.number || '';
            this.elements.invoiceDate.value = data.invoice.date || '';
            this.elements.dueDate.value = data.invoice.dueDate || '';
            this.elements.currency.value = data.invoice.currency || 'USD';
            this.elements.invoiceStatus.value = data.invoice.status || 'unpaid';
            this.elements.taxRate.value = data.invoice.taxRate || 18;
            this.elements.taxRateDisplay.textContent = data.invoice.taxRate || 18;
        }
        
        if (data.footer) {
            this.elements.notes.value = data.footer.notes || '';
            this.elements.signature.value = data.footer.signature || '';
        }
        
        // Load logo
        if (data.logo) {
            this.logoData = data.logo;
            this.updateLogoPreview();
            this.elements.cropLogo.disabled = false;
            this.elements.removeLogo.disabled = false;
        }
        
        // Load items
        if (data.items && Array.isArray(data.items)) {
            this.elements.itemsList.innerHTML = '';
            this.invoiceData.items = [];
            
            data.items.forEach(item => {
                this.addNewItem();
                const lastItem = this.elements.itemsList.lastElementChild;
                if (lastItem) {
                    lastItem.querySelector('.item-name-input').value = item.name || '';
                    lastItem.querySelector('.item-quantity-input').value = item.quantity || 1;
                    lastItem.querySelector('.item-price-input').value = item.price || 0;
                    this.updateItemTotal(lastItem.dataset.id);
                }
            });
        }
        
        // Update everything
        this.updateInvoice();
        this.updateTotals();
    }

    // Reset form
    resetForm() {
        if (confirm('Are you sure you want to reset the form? All unsaved data will be lost.')) {
            this.invoiceData = this.getDefaultInvoiceData();
            this.logoData = null;
            
            // Reset form fields
            this.elements.companyName.value = '';
            this.elements.companyAddress.value = '';
            this.elements.gstNumber.value = '';
            this.elements.clientName.value = '';
            this.elements.clientAddress.value = '';
            this.elements.notes.value = '';
            this.elements.signature.value = '';
            
            // Reset items
            this.elements.itemsList.innerHTML = '';
            this.addNewItem();
            
            // Reset logo
            this.elements.logoPreview.innerHTML = `
                <i class="fas fa-building fa-3x"></i>
                <span>Company Logo</span>
            `;
            this.elements.cropLogo.disabled = true;
            this.elements.removeLogo.disabled = true;
            this.elements.logoUpload.value = '';
            
            // Update invoice number
            this.updateInvoiceNumber();
            
            // Update dates
            const today = new Date();
            const dueDate = new Date(today);
            dueDate.setDate(today.getDate() + 30);
            
            this.elements.invoiceDate.value = today.toISOString().split('T')[0];
            this.elements.dueDate.value = dueDate.toISOString().split('T')[0];
            
            // Reset other fields
            this.elements.currency.value = 'USD';
            this.elements.invoiceStatus.value = 'unpaid';
            this.elements.taxRate.value = 18;
            this.elements.taxRateDisplay.textContent = '18';
            
            // Reset zoom
            this.zoomLevel = 1;
            this.applyPreviewZoom();
            
            // Update everything
            this.updateInvoice();
            this.updateTotals();
        }
    }

    // Save template
    saveTemplate() {
        const templateName = prompt('Enter template name:');
        if (!templateName) return;
        
        const template = {
            name: templateName,
            data: {
                ...this.invoiceData,
                logo: this.logoData
            },
            savedAt: new Date().toISOString()
        };
        
        // Get existing templates
        const templates = JSON.parse(localStorage.getItem('invoiceTemplates') || '[]');
        templates.push(template);
        
        // Save to localStorage
        localStorage.setItem('invoiceTemplates', JSON.stringify(templates));
        alert(`Template "${templateName}" saved successfully!`);
    }

    // Load template
    loadTemplate() {
        const templates = JSON.parse(localStorage.getItem('invoiceTemplates') || '[]');
        
        if (templates.length === 0) {
            alert('No saved templates found.');
            return;
        }
        
        const templateNames = templates.map(t => t.name);
        const selectedName = prompt(`Available templates:\n${templateNames.join('\n')}\n\nEnter template name to load:`);
        
        if (!selectedName) return;
        
        const template = templates.find(t => t.name === selectedName);
        if (!template) {
            alert('Template not found.');
            return;
        }
        
        this.loadInvoiceData(template.data);
        alert(`Template "${selectedName}" loaded successfully!`);
    }

    // Export PDF
    async exportPDF() {
        const { jsPDF } = window.jspdf;
        
        // Create loading overlay
        const overlay = document.createElement('div');
        overlay.className = 'pdf-loading-overlay';
        overlay.innerHTML = `
            <div class="pdf-loading">
                <div class="spinner"></div>
                <p>Generating PDF...</p>
            </div>
        `;
        document.body.appendChild(overlay);
        
        try {
            // Wait a bit to ensure overlay is rendered
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Capture the invoice as image
            const canvas = await html2canvas(this.elements.invoicePreview, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                allowTaint: true,
                foreignObjectRendering: false
            });
            
            const imgData = canvas.toDataURL('image/png', 1.0);
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
                compress: true
            });
            
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            
            // Calculate dimensions to fit A4 with margins
            const imgWidth = pageWidth - 40; // 20mm margins
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            // Check if image fits on one page
            if (imgHeight > pageHeight - 40) {
                // If too tall, scale down
                const scale = (pageHeight - 40) / imgHeight;
                pdf.addImage(imgData, 'PNG', 20, 20, imgWidth * scale, imgHeight * scale);
            } else {
                // Center vertically
                const yOffset = (pageHeight - imgHeight) / 2;
                pdf.addImage(imgData, 'PNG', 20, yOffset, imgWidth, imgHeight);
            }
            
            // Save PDF
            pdf.save(`Invoice_${this.invoiceData.invoice.number}.pdf`);
            
        } catch (error) {
            console.error('PDF generation error:', error);
            alert('Error generating PDF. Please try again.');
        } finally {
            // Remove overlay
            if (overlay.parentNode) {
                overlay.remove();
            }
        }
    }

    // Toggle fullscreen preview
    toggleFullscreen() {
        const preview = this.elements.invoicePreview;
        
        if (!document.fullscreenElement) {
            if (preview.requestFullscreen) {
                preview.requestFullscreen();
            } else if (preview.webkitRequestFullscreen) {
                preview.webkitRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
        }
    }

    // Zoom preview
    zoomPreview(delta) {
        this.zoomLevel = Math.max(0.5, Math.min(2, this.zoomLevel + delta));
        this.applyPreviewZoom();
    }

    // Apply zoom to preview
    applyPreviewZoom() {
        this.elements.invoicePreview.style.transform = `scale(${this.zoomLevel})`;
        this.elements.zoomLevel.textContent = `${Math.round(this.zoomLevel * 100)}%`;
    }

    // Handle keyboard shortcuts
    handleKeyboardShortcuts(event) {
        // Ctrl+S to save template
        if ((event.ctrlKey || event.metaKey) && event.key === 's') {
            event.preventDefault();
            this.saveTemplate();
        }
        
        // Ctrl+P to print/export PDF
        if ((event.ctrlKey || event.metaKey) && event.key === 'p') {
            event.preventDefault();
            this.exportPDF();
        }
        
        // Ctrl+N to add new item
        if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
            event.preventDefault();
            this.addNewItem();
        }
    }

    // Format currency
    formatCurrency(amount, currency = 'USD', includeSymbol = true) {
        const symbols = {
            'USD': '$',
            'EUR': '€',
            'GBP': '£',
            'JPY': '¥',
            'INR': '₹',
            'CAD': 'C$'
        };
        
        const symbol = symbols[currency] || '$';
        const formatted = amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        
        return includeSymbol ? `${symbol}${formatted}` : formatted;
    }

    // Get currency symbol
    getCurrencySymbol(currency) {
        const symbols = {
            'USD': '$',
            'EUR': '€',
            'GBP': '£',
            'JPY': '¥',
            'INR': '₹',
            'CAD': 'C$'
        };
        
        return symbols[currency] || '$';
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.invoiceApp = new InvoiceGenerator();
});