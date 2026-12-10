// BEGIN AI-GENERATED CODE
// FreshFlow inventory, QR scanning, temperature demo, and food-waste facts.

// Product definitions and educational content.
const PRODUCTS = {
  'MELK-01': { name: 'Melk', emoji: '🥛', shelfLifeDays: 5 },
  'BROC-02': { name: 'Broccoli', emoji: '🥦', shelfLifeDays: 4 },
  'KIPF-03': { name: 'Kipfilet', emoji: '🍗', shelfLifeDays: 2 },
  'YOGH-04': { name: 'Yoghurt', emoji: '🥣', shelfLifeDays: 7 },
  'BROD-05': { name: 'Brood', emoji: '🍞', shelfLifeDays: 3 },
  'TOMA-06': { name: 'Tomaten', emoji: '🍅', shelfLifeDays: 6 }
};

const FOOD_WASTE_FACTS = [
  'Ongeveer een derde van al het voedsel dat wordt gemaakt, gaat wereldwijd verloren of wordt weggegooid.',
  'SDG 12.3: in 2030 moet de voedselverspilling per persoon in winkels en bij consumenten wereldwijd gehalveerd zijn.',
  '“Ten minste houdbaar tot” gaat over kwaliteit, niet over veiligheid. “Te gebruiken tot” wel, vooral bij vlees en vis.',
  'FEFO betekent First Expired, First Out: wat het eerst bederft, eet je het eerst. FreshFlow doet die sortering voor je.',
  'Een koelkast staat ideaal rond 4 °C en nooit warmer dan 7 °C. Daarboven bederft eten sneller.',
  'In een studentenhuis koopt vaak iedereen apart in, waardoor niemand ziet wat er al ligt. Precies dat lost FreshFlow op.'
];

const INVENTORY_STORAGE_KEY = 'ff_inv';
const STATS_STORAGE_KEY = 'ff_st';
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function getElement(elementId) {
  return document.getElementById(elementId);
}

// Resolve page elements once while keeping the HTML's existing IDs unchanged.
const elements = {
  message: getElement('msg'),
  inventoryList: getElement('list'),
  inventoryCount: getElement('sIn'),
  savedCount: getElement('sSaved'),
  wastedCount: getElement('sWaste'),
  addModeButton: getElement('mAdd'),
  useModeButton: getElement('mUse'),
  manualCodeInput: getElement('manual'),
  manualScanButton: getElement('manBtn'),
  video: getElement('vid'),
  cameraButton: getElement('scanBtn'),
  scanCanvas: getElement('cv'),
  qrCards: getElement('qrs'),
  temperatureInput: getElement('temp'),
  temperatureValue: getElement('tv'),
  temperatureBadge: getElement('tb'),
  foodWasteFact: getElement('fact'),
  nextFactButton: getElement('nextFact')
};

// Keep the stored item shape (including `exp`) stable for existing browser data.
let inventory = [];
let stats = { saved: 0, waste: 0 };
let scanMode = 'add';

function loadSavedData() {
  try {
    const savedInventory = JSON.parse(localStorage.getItem(INVENTORY_STORAGE_KEY) || '[]');
    if (Array.isArray(savedInventory)) {
      inventory = savedInventory;
    }

    const savedStats = JSON.parse(localStorage.getItem(STATS_STORAGE_KEY) || 'null');
    if (savedStats) {
      stats = savedStats;
    }
  } catch (error) {
    // Storage can be unavailable or contain invalid JSON; the in-memory defaults still work.
    console.warn('Unable to load saved FreshFlow data.', error);
  }
}

function saveData() {
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(inventory));
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch (error) {
    // Storage can be unavailable (for example, in a restricted browser context).
    console.warn('Unable to save FreshFlow data.', error);
  }
}

function formatDateAsIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function daysUntilExpiry(expiryDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(`${expiryDate}T00:00:00`);
  return Math.round((expiry - today) / MILLISECONDS_PER_DAY);
}

function showMessage(message) {
  elements.message.textContent = message;
}

function getExpiryStatus(daysLeft) {
  if (daysLeft < 0) {
    return { badgeClass: 'b', label: 'Verlopen' };
  }

  if (daysLeft === 0) {
    return { badgeClass: 'w', label: 'Vandaag op!' };
  }

  if (daysLeft <= 2) {
    const dayLabel = daysLeft === 1 ? 'dag' : 'dagen';
    return { badgeClass: 'w', label: `Nog ${daysLeft} ${dayLabel}` };
  }

  return { badgeClass: '', label: `Nog ${daysLeft} dagen` };
}

function renderInventory() {
  // FEFO: sort by expiry date so the item expiring first appears at the top.
  inventory.sort((firstItem, secondItem) => firstItem.exp.localeCompare(secondItem.exp));

  const inventoryCards = inventory.map((item) => {
    const product = PRODUCTS[item.code];
    const daysLeft = daysUntilExpiry(item.exp);
    const expiryStatus = getExpiryStatus(daysLeft);
    const displayedExpiryDate = item.exp.split('-').reverse().join('-');

    return `
      <div class="card item">
        <span class="e">${product.emoji}</span>
        <div class="i">
          <strong>${product.name}</strong>
          <small>Houdbaar tot ${displayedExpiryDate}</small>
        </div>
        <span class="badge ${expiryStatus.badgeClass}">${expiryStatus.label}</span>
        <button data-a="eat" data-id="${item.id}" title="Opgegeten">✅</button>
        <button data-a="bin" data-id="${item.id}" title="Weggegooid">🗑️</button>
      </div>
    `;
  });

  elements.inventoryList.innerHTML = inventoryCards.join('') ||
    '<div class="card empty">Je koelkast is leeg. Scan een product om te beginnen.</div>';
  elements.inventoryCount.textContent = inventory.length;
  elements.savedCount.textContent = stats.saved;
  elements.wastedCount.textContent = stats.waste;
}

function removeInventoryItem(itemId, wasEaten) {
  const itemIndex = inventory.findIndex((item) => item.id === itemId);
  if (itemIndex < 0) {
    return;
  }

  const [item] = inventory.splice(itemIndex, 1);
  if (wasEaten && daysUntilExpiry(item.exp) >= 0) {
    stats.saved++;
  } else {
    stats.waste++;
  }

  saveData();
  renderInventory();
}

function handleScannedCode(rawCode) {
  const productCode = String(rawCode || '').trim().toUpperCase().replace(/^FF:/, '');
  const product = PRODUCTS[productCode];

  if (!product) {
    showMessage(`❓ Onbekende code: ${productCode}`);
    return;
  }

  if (scanMode === 'add') {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + product.shelfLifeDays);

    inventory.push({
      id: Date.now() + Math.random(),
      code: productCode,
      exp: formatDateAsIso(expiryDate)
    });

    showMessage(`✅ ${product.emoji} ${product.name} toegevoegd`);
    saveData();
    renderInventory();
    return;
  }

  // When using a product, remove the matching item with the nearest expiry date (FEFO).
  const nextToExpire = inventory
    .filter((item) => item.code === productCode)
    .sort((firstItem, secondItem) => firstItem.exp.localeCompare(secondItem.exp))[0];

  if (!nextToExpire) {
    showMessage(`Geen ${product.name.toLowerCase()} in de voorraad`);
    return;
  }

  removeInventoryItem(nextToExpire.id, true);
  showMessage(`🍽️ ${product.name} opgegeten (oudste eerst, FEFO)`);
}

elements.inventoryList.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) {
    return;
  }

  removeInventoryItem(Number(button.dataset.id), button.dataset.a === 'eat');
});

function setScanMode(newMode) {
  scanMode = newMode;
  elements.addModeButton.className = newMode === 'add' ? 'on' : '';
  elements.useModeButton.className = newMode === 'use' ? 'on' : '';
  showMessage('');
}

elements.addModeButton.onclick = () => setScanMode('add');
elements.useModeButton.onclick = () => setScanMode('use');

elements.manualScanButton.onclick = () => {
  handleScannedCode(elements.manualCodeInput.value);
  elements.manualCodeInput.value = '';
};

elements.manualCodeInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    elements.manualScanButton.click();
  }
});

// Camera scanning prefers the browser BarcodeDetector API, then falls back to jsQR.
let cameraStream = null;
let scanAnimationFrameId = 0;
let lastScannedValue = '';
let lastScannedAt = 0;
let barcodeDetector = null;

function stopCamera() {
  cancelAnimationFrame(scanAnimationFrameId);

  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  elements.video.style.display = 'none';
  elements.cameraButton.textContent = '📷 Start camera';
}

function processDetectedCode(value) {
  const now = Date.now();
  const isNewScan = value && (value !== lastScannedValue || now - lastScannedAt > 2500);

  if (isNewScan) {
    lastScannedValue = value;
    lastScannedAt = now;
    handleScannedCode(value);
  }
}

function scanVideoFrame() {
  const video = elements.video;
  if (!cameraStream) {
    return;
  }

  if (video.readyState >= 2) {
    if (barcodeDetector) {
      barcodeDetector.detect(video)
        .then((results) => {
          processDetectedCode(results[0] && results[0].rawValue);
          scanAnimationFrameId = requestAnimationFrame(scanVideoFrame);
        })
        .catch(() => {
          scanAnimationFrameId = requestAnimationFrame(scanVideoFrame);
        });
      return;
    }

    if (window.jsQR) {
      const canvas = elements.scanCanvas;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const result = window.jsQR(imageData.data, canvas.width, canvas.height);
      processDetectedCode(result && result.data);
    }
  }

  scanAnimationFrameId = requestAnimationFrame(scanVideoFrame);
}

elements.cameraButton.onclick = () => {
  if (cameraStream) {
    stopCamera();
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showMessage('Camera niet beschikbaar. Typ de code of gebruik “Simuleer scan”.');
    return;
  }

  try {
    if ('BarcodeDetector' in window) {
      barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
    }
  } catch (error) {
    // Keep barcodeDetector null so scanVideoFrame uses jsQR when available.
    barcodeDetector = null;
  }

  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    .then((stream) => {
      cameraStream = stream;
      const video = elements.video;
      video.srcObject = stream;
      video.style.display = 'block';
      video.play();

      elements.cameraButton.textContent = '⏹️ Stop camera';
      showMessage('Houd een QR-code voor de camera…');
      scanVideoFrame();
    })
    .catch(() => {
      showMessage('Geen toegang tot de camera. Typ de code of gebruik “Simuleer scan”.');
    });
};

function buildQrCards() {
  const productCodes = Object.keys(PRODUCTS);
  const qrCards = productCodes.map((productCode) => {
    const product = PRODUCTS[productCode];

    return `
      <div class="card qr">
        <p>${product.emoji} ${product.name}</p>
        <small>${productCode}</small>
        <div class="c" id="q-${productCode}"></div>
        <br>
        <button data-c="${productCode}">Simuleer scan</button>
      </div>
    `;
  });

  elements.qrCards.innerHTML = qrCards.join('');

  // The QR-code library is loaded by index.html; the cards remain usable without it.
  productCodes.forEach((productCode) => {
    try {
      if (window.QRCode) {
        new window.QRCode(getElement(`q-${productCode}`), {
          text: `FF:${productCode}`,
          width: 104,
          height: 104
        });
      }
    } catch (error) {
      // QR generation is optional; the simulated-scan buttons still work.
    }
  });
}

elements.qrCards.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button) {
    handleScannedCode(button.dataset.c);
  }
});

elements.temperatureInput.oninput = (event) => {
  const temperature = parseFloat(event.currentTarget.value);
  const temperatureBadge = elements.temperatureBadge;
  elements.temperatureValue.textContent = temperature;

  if (temperature <= 5) {
    temperatureBadge.textContent = 'Prima';
    temperatureBadge.className = 'badge';
  } else if (temperature <= 7) {
    temperatureBadge.textContent = 'Let op: te warm';
    temperatureBadge.className = 'badge w';
  } else {
    temperatureBadge.textContent = 'Alarm: eten bederft sneller';
    temperatureBadge.className = 'badge b';
  }
};

let nextFoodWasteFactIndex = Math.floor(Math.random() * FOOD_WASTE_FACTS.length);

function showNextFoodWasteFact() {
  elements.foodWasteFact.textContent = FOOD_WASTE_FACTS[nextFoodWasteFactIndex];
  nextFoodWasteFactIndex = (nextFoodWasteFactIndex + 1) % FOOD_WASTE_FACTS.length;
}

elements.nextFactButton.onclick = showNextFoodWasteFact;

loadSavedData();
renderInventory();
buildQrCards();
showNextFoodWasteFact();

// END AI-GENERATED CODE
