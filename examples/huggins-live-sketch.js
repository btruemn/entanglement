let huggins;

function setup() {
  const container = document.getElementById('canvas-container');
  const canvas = createCanvas(600, 600, SVG);
  canvas.parent(container);
  noLoop();

  bindControl('#redraw-button', () => redrawHuggins());
  bindControl('#randomize-button', () => randomizeInputs());
  bindControl('#export-svg-button', () => exportHugginsSVG());
  bindControl('#download-button', () => downloadPreviewImage());

  const fields = [
    'holeDiameter',
    'curve',
    'gridSpacing',
    'gridVary',
    'gridXVary',
    'gridYVary',
    'lineWidth',
  ];
  fields.forEach(bindSliderPair);

  ['canvasWidth', 'canvasHeight'].forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      element.addEventListener('change', () => redrawHuggins());
    }
  });

  document.getElementById('holesShow').addEventListener('change', () => redrawHuggins());
  document.getElementById('holeFillColor').addEventListener('input', () => redrawHuggins());

  redrawHuggins();
}

function bindControl(selector, callback) {
  const element = document.querySelector(selector);
  if (element) {
    element.addEventListener('click', callback);
  }
}

function bindSliderPair(name) {
  const slider = document.getElementById(name);
  const valueLabel = document.getElementById(`${name}Value`);
  if (!slider || !valueLabel) {
    return;
  }

  const update = () => {
    const value = slider.value;
    valueLabel.textContent = value;
    redrawHuggins();
  };

  slider.addEventListener('input', update);
  slider.addEventListener('wheel', event => {
    event.preventDefault();
    const step = Number(slider.step) || 1;
    const delta = -Math.sign(event.deltaY) * step;
    const min = Number(slider.min);
    const max = Number(slider.max);
    const next = Math.min(max, Math.max(min, Number(slider.value) + delta));
    slider.value = next;
    valueLabel.textContent = next;
    redrawHuggins();
  });
}

function randomizeInputs() {
  if (document.getElementById('randomize-holeDiameter').checked) setControlValue('holeDiameter', randomInt(5, 45));
  if (document.getElementById('randomize-curve').checked) setControlValue('curve', randomFloat(0, 20, 0.5));
  if (document.getElementById('randomize-gridSpacing').checked) setControlValue('gridSpacing', randomInt(20, 100));
  if (document.getElementById('randomize-gridVary').checked) setControlValue('gridVary', randomInt(0, 40));
  if (document.getElementById('randomize-gridXVary').checked) setControlValue('gridXVary', randomInt(0, 40));
  if (document.getElementById('randomize-gridYVary').checked) setControlValue('gridYVary', randomInt(0, 40));
  if (document.getElementById('randomize-lineWidth').checked) setControlValue('lineWidth', randomInt(1, 12));
  if (document.getElementById('randomize-holesShow').checked) document.getElementById('holesShow').checked = Math.random() > 0.2;
  if (document.getElementById('randomize-holeFillColor').checked) document.getElementById('holeFillColor').value = randomHexColor();
  redrawHuggins();
}

function setControlValue(name, value) {
  const slider = document.getElementById(name);
  const valueLabel = document.getElementById(`${name}Value`);
  if (slider) slider.value = value;
  if (valueLabel) valueLabel.textContent = value;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max, step) {
  const steps = Math.round((max - min) / step);
  return Math.round((Math.random() * steps)) * step + min;
}

function randomHexColor() {
  return `#${[0, 0, 0].map(() => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('')}`;
}

function readNumber(id, fallback) {
  const element = document.getElementById(id);
  if (!element) return fallback;
  const value = Number(element.value);
  return Number.isFinite(value) ? value : fallback;
}

function getHugginsOptions() {
  return {
    holeDiameter: readNumber('holeDiameter', 15),
    curve: readNumber('curve', 5),
    holesShow: document.getElementById('holesShow').checked,
    holeFillColor: document.getElementById('holeFillColor').value || '#000000',
    gridSpacing: readNumber('gridSpacing', 50),
    gridVary: readNumber('gridVary', 0),
    gridXVary: readNumber('gridXVary', 0),
    gridYVary: readNumber('gridYVary', 0),
    lineWidth: readNumber('lineWidth', 1),
  };
}

function getCanvasSize() {
  return {
    width: Math.max(600, Math.min(1200, readNumber('canvasWidth', 600))),
    height: Math.max(600, Math.min(1200, readNumber('canvasHeight', 600))),
  };
}

function redrawHuggins() {
  const canvasSize = getCanvasSize();
  if (width !== canvasSize.width || height !== canvasSize.height) {
    resizeCanvas(canvasSize.width, canvasSize.height);
  }

  const options = getHugginsOptions();

  background(255);

  const buildOptions = { ...options };

  huggins = new Huggins([
    new Point(0, 0),
    new Point(canvasSize.width, 0),
    new Point(canvasSize.width, canvasSize.height),
    new Point(0, canvasSize.height),
  ], buildOptions);

  if (huggins && typeof huggins.paste === 'function') {
    huggins.paste(new Point(huggins.origin.x, huggins.origin.y));
  }
}

function exportHugginsSVG() {
  const canvasSize = getCanvasSize();
  if (width !== canvasSize.width || height !== canvasSize.height) {
    resizeCanvas(canvasSize.width, canvasSize.height);
    redrawHuggins();
  }
  save(`huggins-${canvasSize.width}x${canvasSize.height}.svg`);
}

function downloadPreviewImage() {
  const svgElement = document.querySelector('#canvas-container svg') || document.querySelector('svg');
  if (!svgElement) {
    saveCanvas('huggins-preview', 'png');
    return;
  }

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(svgElement);
  if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
    svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (!svgString.includes('xmlns:xlink="http://www.w3.org/1999/xlink"')) {
    svgString = svgString.replace(/^<svg/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  }

  if (!svgString.includes('width="')) {
    svgString = svgString.replace(/^<svg/, `<svg width="${width}"`);
  }
  if (!svgString.includes('height="')) {
    svgString = svgString.replace(/^<svg/, `<svg height="${height}"`);
  }

  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });

  const drawBitmap = bitmap => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const context = tempCanvas.getContext('2d');
    context.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
    context.drawImage(bitmap, 0, 0, tempCanvas.width, tempCanvas.height);
    if (bitmap.close) {
      bitmap.close();
    }
    tempCanvas.toBlob(blob => {
      if (!blob) {
        saveCanvas('huggins-preview', 'png');
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `huggins-${width}x${height}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    }, 'image/png');
  };

  if (window.createImageBitmap) {
    createImageBitmap(svgBlob)
      .then(drawBitmap)
      .catch(() => {
        const url = URL.createObjectURL(svgBlob);
        const image = new Image();
        image.onload = () => {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = width;
          tempCanvas.height = height;
          const context = tempCanvas.getContext('2d');
          context.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
          context.drawImage(image, 0, 0, tempCanvas.width, tempCanvas.height);
          URL.revokeObjectURL(url);
          tempCanvas.toBlob(blob => {
            if (!blob) {
              saveCanvas('huggins-preview', 'png');
              return;
            }
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `huggins-${width}x${height}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(a.href);
          }, 'image/png');
        };
        image.onerror = () => {
          URL.revokeObjectURL(url);
          saveCanvas('huggins-preview', 'png');
        };
        image.src = url;
      });
  } else {
    const url = URL.createObjectURL(svgBlob);
    const image = new Image();
    image.onload = () => {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = width;
      tempCanvas.height = height;
      const context = tempCanvas.getContext('2d');
      context.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
      context.drawImage(image, 0, 0, tempCanvas.width, tempCanvas.height);
      URL.revokeObjectURL(url);
      tempCanvas.toBlob(blob => {
        if (!blob) {
          saveCanvas('huggins-preview', 'png');
          return;
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `huggins-${width}x${height}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(a.href);
      }, 'image/png');
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      saveCanvas('huggins-preview', 'png');
    };
    image.src = url;
  }
}

function draw() {
  // Framework requires draw(), but we redraw manually.
}
