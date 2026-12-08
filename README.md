# Intelligent Traffic Control Simulation System

This project is a high-performance, real-time traffic control simulation system. It utilizes a stateless C program for deterministic simulation logic, an Express (Node.js) middleware server, and a vibrant, responsive vanilla JavaScript frontend.

## Architecture

- **Backend Logic (C)**: A strictly stateless `traffic.exe` program that receives simulation state via JSON on `stdin` and outputs the updated state via JSON on `stdout`. It applies deterministic rules for emergency overrides, starvation prevention, deadlock resolution, and congestion index calculation.
- **Middleware (Node.js/Express)**: Acts as a bridge between the frontend and the C program. Spawns the C program as a `child_process` and handles timeouts and input/output parsing securely.
- **Frontend (HTML5/CSS3/Vanilla JS)**: A visually impressive dashboard featuring a traffic heatmap, real-time metrics, emergency alerts, and manual controls. State is maintained here.

## Execution Instructions

### Development Setup

1. **Compile the C backend:**
   ```bash
   gcc -std=c11 -Wall -Wextra -o traffic traffic.c
   ```

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

4. **Access the application:**
   Open a web browser and navigate to `http://localhost:3000`.

### Production Deployment

1. **Compile with optimizations:**
   ```bash
   gcc -std=c11 -O2 -o traffic traffic.c
   ```

2. **Install production dependencies:**
   ```bash
   npm install --production
   ```

3. **Start server (using PM2 recommended):**
   ```bash
   pm2 start server.js --name traffic-sim
   ```

## Key Features

- **Adaptive Smart Signal Control:** Dynamic green light allocation based on congestion.
- **Multi-Level Emergency System:** Automatic signal override for Ambulances, Fire Trucks, and VIPs.
- **Starvation Prevention:** Prevents roads from waiting too long (activation at 5 steps).
- **Deadlock Detection:** Automatically senses system lockups and applies 50% recovery reduction.
- **Accident & Pedestrian Modules:** Accidents halve congestion scores, pedestrians increase them.
- **Queue & Spillback Warnings:** Real-time diagnostics for queue capacities overflowing.

## Troubleshooting

- If the server fails to parse output, check `logs/error.log`.
- Ensure the `traffic.exe` (or `./traffic` on Linux/macOS) is successfully built in the same directory as `server.js`.
