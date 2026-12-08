# Intelligent Traffic Control Simulation System - Architecture

This document provides a detailed architectural breakdown of the **Intelligent Traffic Control Simulation System**. The system is composed of 10 primary modules spanning the frontend (Vanilla JS), middleware (Node.js), and backend (C executable). 

---

## 1. Signal Control Module
**Component Location:** C Backend (`traffic.c`)

The Signal Control Module is the core routing engine responsible for adaptive traffic light management. Unlike traditional fixed-time controllers, this module constantly evaluates the `congestion` metric across all active roads (North, South, East, West). 
- **Logic:** It calculates the optimal green light phase to maximize throughput, favoring the direction with the heaviest traffic volume. 
- **Constraints:** It ensures safe yellow-light transitions between phase changes and employs deterministic logic to prevent "flapping" (rapidly switching lights back and forth).

## 2. Emergency Management Module
**Component Location:** C Backend & Frontend Injection

This module guarantees that life-saving and high-priority vehicles (Ambulances, Fire Trucks, VIP convoys) traverse the intersection without delay.
- **Logic:** When an emergency flag is triggered for a specific road via the dashboard, this module takes absolute precedence. It immediately overrides the Signal Control Module, securely halting opposing traffic with red lights and forcing a green light for the emergency path.
- **Recovery:** Once the emergency vehicle clears the intersection, the module seamlessly relinquishes control back to the standard signal control algorithm.

## 3. Deadlock Detection Module
**Component Location:** C Backend (`traffic.c`)

In highly congested scenarios, intersections can experience gridlock where vehicles block each other. The Deadlock Detection Module prevents and mitigates these catastrophic traffic jams.
- **Logic:** It continuously monitors the global "Congestion Index" (the aggregate sum of all queue lengths). If the index breaches a critical threshold (indicating severe gridlock), the module triggers a recovery protocol.
- **Action:** It temporarily applies a 50% capacity reduction throttle to incoming traffic allowances, allowing the intersection queues to systematically drain before resuming normal operations.

## 4. Starvation Prevention Module
**Component Location:** C Backend (`traffic.c`)

Adaptive signal control can sometimes inherently favor busy main roads while neglecting quiet side streets, causing infinite delays. This module ensures system-wide fairness.
- **Logic:** Every simulation cycle a road is forced to wait on a red light, its `starvationCounter` increments. 
- **Action:** If a road's counter exceeds the maximum allowed threshold (5 consecutive cycles), this module forces a green phase for that specific road, entirely bypassing the congestion weight logic. Once served, the counter resets.

## 5. Real-Time Events Module
**Component Location:** Frontend Dashboard & C Backend

Real-world traffic is unpredictable. This module introduces dynamic environmental anomalies to stress-test the system.
- **Accidents:** When an accident is injected onto a road, the module halves that road's effective capacity/congestion score, simulating a blocked lane and forcing the routing engine to adapt.
- **Pedestrians:** When pedestrian crossings are activated, the module artificially inflates the congestion weight of the affected crossing, extending the green light duration to ensure safe pedestrian passage.

## 6. Dashboard Display Module
**Component Location:** Frontend (`index.html`, `style.css`, `dash.js`)

This module is the primary visual interface, designed for clarity, high performance, and situational awareness.
- **Logic:** Utilizing HTML5 Canvas/DOM elements and CSS3 animations, it renders a top-down 2D representation of the intersection. 
- **Features:** It visually maps live traffic light statuses, vehicle queue densities, and moving graphical indicators. It polls the server asynchronously to update the UI without blocking the main browser thread.

## 7. Monitoring & Alert Module
**Component Location:** Frontend

This module acts as the early warning system for traffic operators, providing immediate visual feedback for deteriorating conditions.
- **Logic:** It analyzes the incoming JSON state queue arrays. If any specific road's queue exceeds 80% of its structural capacity, it triggers high-visibility "Spillback Warnings."
- **Visuals:** It generates pulsating, color-coded alert banners across the top of the dashboard, clearly identifying the distressed road and prompting manual intervention if necessary.

## 8. Middleware Server Module
**Component Location:** Node.js Backend (`server.js`)

The middleware acts as the secure, high-speed bridge between the browser dashboard and the C simulation engine.
- **Logic:** Built with Express.js, it exposes HTTP POST endpoints to receive the current simulation state from the frontend. 
- **Process Orchestration:** It spawns the `traffic.exe` C program as a native `child_process`. It pipes the JSON payload into the executable's standard input (`stdin`), captures the updated state from standard output (`stdout`), and relays it back to the client. It also enforces strict execution timeouts to prevent server hangs.

## 9. Data Processing Module
**Component Location:** C Backend (`traffic.c`)

Because real-time simulation requires immense speed, the heavy lifting is offloaded to a compiled C executable. This module handles all state serialization.
- **Logic:** It operates in a strictly stateless manner. It reads the raw JSON string from `stdin`, parses it into strictly typed C `structs` (Roads, Queues, Global State), executes the deterministic modules (Modules 1-4), and then stringifies the resulting structs back into a valid JSON string.
- **Constraints:** Ensures memory-safe operations, preventing buffer overflows and memory leaks during the continuous polling cycles.

## 10. Reporting & Metrics Module
**Component Location:** Full Stack

This module calculates, tracks, and displays key performance indicators (KPIs) to evaluate the efficiency of the intersection.
- **Logic:** The C backend computes complex metrics such as the dynamic Congestion Index. The frontend receives these metrics and maps them to dynamic data cards on the dashboard.
- **Features:** It provides real-time numerical updates on queue lengths, active emergencies, starved roads, and the overall health of the traffic flow, providing a comprehensive statistical overview to the operator.
