let bluetoothDevice, uartCharacteristic;

// ---------- Bluetooth Connection ----------
async function connect() {
  try {
    bluetoothDevice = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: 'BBC micro:bit' }],
      optionalServices: ['6e400001-b5a3-f393-e0a9-e50e24dcca9e'] // Nordic UART
    });

    const server = await bluetoothDevice.gatt.connect();
    const service = await server.getPrimaryService('6e400001-b5a3-f393-e0a9-e50e24dcca9e');

    // ✅ RX characteristic (send commands)
    uartCharacteristic = await service.getCharacteristic('6e400003-b5a3-f393-e0a9-e50e24dcca9e');

    alert("✅ Connected to Micro:bit!");
  } catch (error) {
    console.error(error);
    alert("❌ Connection failed: " + error);
  }
}

async function sendCommand(cmd) {
  if (!uartCharacteristic) {
    console.warn("⚠️ Not connected!");
    return;
  }
  let encoder = new TextEncoder();
  try {
    await uartCharacteristic.writeValue(encoder.encode(cmd + "\n"));
    console.log("Sent:", cmd);
  } catch (error) {
    console.error("Write error:", error);
  }
}

// ---------- Joystick Logic ----------
const joystickBase = document.getElementById("joystick-base");
const joystickHandle = document.getElementById("joystick-handle");

let isDragging = false;
let center = { x: 0, y: 0 };
const maxRadius = 60; // movement limit

function getDirection(x, y) {
  const distance = Math.sqrt(x * x + y * y);
  if (distance < 20) return "stop";

  if (Math.abs(x) > Math.abs(y)) {
    return x > 0 ? "right" : "left";
  } else {
    return y > 0 ? "down" : "up";
  }
}

function handleMove(clientX, clientY) {
  const dx = clientX - center.x;
  const dy = clientY - center.y;
  const distance = Math.min(maxRadius, Math.sqrt(dx * dx + dy * dy));

  const angle = Math.atan2(dy, dx);
  const newX = distance * Math.cos(angle);
  const newY = distance * Math.sin(angle);

  joystickHandle.style.transform = `translate(calc(-50% + ${newX}px), calc(-50% + ${newY}px))`;

  const direction = getDirection(newX, newY);
  sendCommand(direction);
}

function resetJoystick() {
  joystickHandle.style.transform = "translate(-50%, -50%)";
  sendCommand("stop");
}

// ---------- Mouse Events ----------
joystickBase.addEventListener("mousedown", (e) => {
  isDragging = true;
  const rect = joystickBase.getBoundingClientRect();
  center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  handleMove(e.clientX, e.clientY);
});

window.addEventListener("mousemove", (e) => {
  if (isDragging) handleMove(e.clientX, e.clientY);
});

window.addEventListener("mouseup", () => {
  if (isDragging) {
    isDragging = false;
    resetJoystick();
  }
});

// ---------- Touch Events ----------
joystickBase.addEventListener("touchstart", (e) => {
  e.preventDefault();
  isDragging = true;
  const rect = joystickBase.getBoundingClientRect();
  center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  handleMove(e.touches[0].clientX, e.touches[0].clientY);
});

joystickBase.addEventListener("touchmove", (e) => {
  e.preventDefault();
  if (isDragging) handleMove(e.touches[0].clientX, e.touches[0].clientY);
});

joystickBase.addEventListener("touchend", (e) => {
  e.preventDefault();
  isDragging = false;
  resetJoystick();
});

// ---------- Bind Connect Button ----------
document.getElementById("connectBtn").addEventListener("click", connect);