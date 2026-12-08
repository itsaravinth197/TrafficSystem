\# Intelligent Traffic Control Simulation System



A full-stack traffic management simulation that demonstrates adaptive traffic signal control, congestion monitoring, and intelligent traffic management using C, Node.js, Express.js, and JavaScript.



\## Overview



The system simulates traffic conditions across multiple intersections and applies intelligent decision-making mechanisms to improve traffic flow.



It consists of three main components:



\- \*\*C Simulation Engine:\*\* Processes traffic conditions and implements simulation logic.

\- \*\*Node.js \& Express Backend:\*\* Connects the frontend with the C simulation engine.

\- \*\*Web Dashboard:\*\* Displays traffic conditions, signal states, alerts, and simulation metrics.



\## System Architecture



```text

Frontend Dashboard (HTML, CSS, JavaScript)

&#x20;                 |

&#x20;                 v

&#x20;         Node.js / Express

&#x20;                 |

&#x20;                 v

&#x20;          C Simulation Engine

&#x20;                 |

&#x20;                 v

&#x20;            JSON Output

&#x20;                 |

&#x20;                 v

&#x20;         Dashboard Updates

```



The frontend sends simulation requests to the Express server. The server executes the C program as a child process, receives its JSON output, and returns the results to the dashboard.



\## Features



| Feature | Description |

|---|---|

| Adaptive Signal Control | Adjusts traffic signal allocation based on congestion. |

| Emergency Prioritization | Provides priority to ambulances, fire trucks, and VIP vehicles. |

| Starvation Prevention | Prevents roads from waiting indefinitely. |

| Deadlock Detection | Identifies simulated traffic deadlocks and applies recovery logic. |

| Accident Simulation | Models the impact of accidents on traffic conditions. |

| Pedestrian Simulation | Incorporates pedestrian-related traffic conditions. |

| Queue Monitoring | Detects queue capacity and spillback conditions. |

| Interactive Dashboard | Visualizes traffic conditions, metrics, and alerts. |



\## Technologies Used



| Technology | Application |

|---|---|

| C | Traffic simulation engine |

| Node.js | Backend runtime |

| Express.js | Server and API handling |

| HTML5 | Webpage structure |

| CSS3 | Dashboard styling |

| JavaScript | Frontend functionality |

| JSON | Data exchange |

| GCC | C compiler |



\## Project Structure



```text

TrafficSystem/

│

├── public/

│   ├── index.html

│   ├── script.js

│   └── style.css

│

├── server.js

├── traffic.c

├── package.json

├── package-lock.json

│

├── ARCHITECTURE.md

├── Traffic\_System\_Report.pdf

├── Traffic\_System\_Report.tex

└── README.md

```



\## Installation and Execution



\### Prerequisites



\- Node.js and npm

\- GCC compiler

\- Modern web browser



\### 1. Clone the Repository



```bash

git clone https://github.com/itsaravinth197/TrafficSystem.git

cd TrafficSystem

```



\### 2. Compile the C Program



\*\*Windows:\*\*



```bash

gcc -std=c11 -Wall -Wextra -o traffic.exe traffic.c

```



\*\*Linux / macOS:\*\*



```bash

gcc -std=c11 -Wall -Wextra -o traffic traffic.c

```



\### 3. Install Dependencies



```bash

npm install

```



\### 4. Start the Server



```bash

npm start

```



\### 5. Access the Application



Open the following URL in your browser:



`http://localhost:3000`



\## Backend API



The frontend communicates with the Node.js server through HTTP requests.



| Endpoint | Method | Purpose |

|---|---|---|

| `/api/simulate` | POST | Processes traffic simulation requests. |



The server executes the C simulation engine and returns the resulting simulation data in JSON format.



\## Documentation



The complete project report contains the problem statement, system design, implementation details, and project documentation.



\*\*\[View Complete Project Report (PDF)](Traffic\_System\_Report.pdf)\*\*



For additional technical details, refer to \[ARCHITECTURE.md](ARCHITECTURE.md).



\## Future Enhancements



\- Integration with real-time traffic data.

\- GPS-based traffic monitoring.

\- AI-driven traffic signal optimization.

\- Live updates using WebSockets.

\- Advanced traffic analytics and report generation.



\## Conclusion



The Intelligent Traffic Control Simulation System demonstrates the integration of systems programming and web technologies to model intelligent traffic management. It provides a simulation environment for exploring adaptive signal control, emergency prioritization, congestion handling, and traffic flow optimization.



\---



\*Developed as an academic software development project.\*

