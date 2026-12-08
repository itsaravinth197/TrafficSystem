const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure logs directory exists
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir);
}

const logError = (msg) => {
    console.error(msg);
    fs.appendFileSync(path.join(logsDir, 'error.log'), `${new Date().toISOString()} - ${msg}\n`);
};

app.post('/api/simulate', (req, res) => {
    const inputJSON = JSON.stringify(req.body);
    
    // Spawn the C executable
    const executable = process.platform === 'win32' ? 'traffic.exe' : './traffic';
    const child = spawn(path.join(__dirname, executable));
    
    let stdoutData = '';
    let stderrData = '';
    
    child.stdout.on('data', (data) => {
        stdoutData += data.toString();
    });
    
    child.stderr.on('data', (data) => {
        stderrData += data.toString();
    });
    
    child.on('close', (code) => {
        clearTimeout(timeoutId);
        
        if (stderrData) {
            logError(`C Program stderr: ${stderrData}`);
        }
        
        try {
            const result = JSON.parse(stdoutData.trim());
            if (result.error) {
                res.status(400).json(result);
            } else {
                res.status(200).json(result);
            }
        } catch (e) {
            logError(`Failed to parse C program output: ${stdoutData}`);
            res.status(500).json({
                error: true,
                error_type: "invalid_json_output",
                error_message: "Failed to parse simulation output",
                affected_road: null
            });
        }
    });
    
    child.on('error', (err) => {
        clearTimeout(timeoutId);
        logError(`Failed to start child process: ${err.message}`);
        res.status(500).json({
            error: true,
            error_type: "process_spawn_error",
            error_message: "Could not execute simulation engine",
            affected_road: null
        });
    });

    // 5-second timeout
    const timeoutId = setTimeout(() => {
        child.kill();
        logError("C program timed out after 5000ms");
        res.status(500).json({
            error: true,
            error_type: "timeout_internal",
            error_message: "Simulation engine timed out",
            affected_road: null
        });
    }, 5000);

    // Send data to stdin
    child.stdin.write(inputJSON);
    child.stdin.end();
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
