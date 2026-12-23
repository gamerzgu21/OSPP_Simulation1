let Processcount = 0;
let Uram = 0;
let Tram = 100;
let Aram = 100;
let Udisk = 0;
let Tdisk = 500;
let processes = [];
let completedProcesses = [];

let s = document.getElementById("processSize");

document.getElementById("createBtn").addEventListener("click", function() {
    let size = Number(s.value);

    if (isNaN(size) || size <= 0 || size > Tdisk) {
        alert("Invalid Process Size");
    }
    else if (Udisk + size > Tdisk) {
        alert("Not enough Virtual Disk space!");
    }
    else {
        Processcount++;

        let pid = "P" + Processcount;

        processes.push({ pid: pid, size: size, location: "disk" });

        Udisk += size;
        updateUsage();
        renderProcesses();
        s.value = "";
    }
});

function loadToRAM(pid) {
    let p = findProcess(pid);
    if (p === null) return;

    if (p.location === "ram") {
        alert(pid + " is already in RAM.");
        return;
    }

    if (p.size > Aram) {
        alert("Not enough RAM available! Required: " + p.size +
              " MB, Available: " + Aram + " MB. Swap out another process first.");
        return;
    }

    // Load the process into RAM.
    Aram -= p.size;
    Uram += p.size;
    Udisk -= p.size;
    p.location = "ram";

    updateUsage();
    renderProcesses();
}

async function executeRAMProcesses() {
    let ramProcesses = processes.filter(function(p) {
        return p.location === "ram";
    });

    if (ramProcesses.length === 0) {
        alert("No processes in RAM to execute.");
        return;
    }

    let executeBtn = document.getElementById("executeBtn");
    executeBtn.disabled = true;
    executeBtn.style.opacity = "0.7";
    executeBtn.textContent = "Executing...";

    for (let i = 0; i < ramProcesses.length; i++) {
        let p = ramProcesses[i];

        // Give 0.5 sec gap
        await new Promise(resolve => setTimeout(resolve, 500));

        // Execute and remove the process
        completedProcesses.push({ pid: p.pid, size: p.size });

        Uram -= p.size;
        processes = processes.filter(function(process) {
            return process.pid !== p.pid;
        });

        updateUsage();
        renderProcesses();
        renderCompletedProcesses();
    }

    executeBtn.disabled = false;
    executeBtn.style.opacity = "1";
    executeBtn.textContent = "Execute RAM Processes";
}

document.getElementById("executeBtn").addEventListener("click", executeRAMProcesses);

function swapOut(pid) {
    let p = findProcess(pid);
    if (p === null) return;

    if (p.location === "disk") {
        alert(pid + " is already on the Disk.");
        return;
    }

    if (p.size > (Tdisk - Udisk)) {
        alert("Not enough Disk space! Required: " + p.size +
              " MB, Available: " + (Tdisk - Udisk) + " MB.");
        return;
    }

    Uram -= p.size;
    Aram += p.size;
    Udisk += p.size;
    p.location = "disk";

    updateUsage();
    renderProcesses();
}

function renderCompletedProcesses() {
    let completedList = document.getElementById("completedList");
    if (!completedList) return;

    completedList.innerHTML = "";

    if (completedProcesses.length === 0) {
        completedList.innerHTML = '<p class="completed-empty">No processes executed yet.</p>';
        return;
    }

    completedProcesses.forEach(function(p) {
        let row = document.createElement("div");
        row.className = "process-row completed-row";

        let info = document.createElement("span");
        info.className = "process-info";
        info.textContent = p.pid + " - " + p.size + " MB";

        let badge = document.createElement("span");
        badge.className = "badge badge-completed";
        badge.textContent = "EXECUTED";

        row.appendChild(info);
        row.appendChild(badge);
        completedList.appendChild(row);
    });
}

function findProcess(pid) {
    for (let i = 0; i < processes.length; i++) {
        if (processes[i].pid === pid) return processes[i];
    }
    return null;
}

function updateUsage() {
    Aram = Tram - Uram;

    document.getElementById("use").textContent      = "In Use: " + Uram + " MB";
    document.getElementById("ramAvail").textContent = "Available: " + Aram + " MB";
    document.getElementById("Disk").textContent     = "In Use: " + Udisk + " MB";
    document.getElementById("diskAvail").textContent = "Available: " + (Tdisk - Udisk) + " MB";

    renderBar("ramBar",  "ram",  Tram);
    renderBar("diskBar", "disk", Tdisk);
}

function renderBar(barId, location, total) {
    let bar = document.getElementById(barId);
    bar.innerHTML = "";

    let procsHere = processes.filter(function(p) {
        return p.location === location;
    });

    if (procsHere.length === 0) {
        bar.innerHTML = '<span class="bar-empty">Empty</span>';
        return;
    }

    procsHere.forEach(function(p) {
        let block = document.createElement("div");
        block.className = "bar-block";
        block.style.width = (p.size / total * 100) + "%";
        block.title = p.pid + " - " + p.size + " MB";
        block.textContent = p.pid;
        bar.appendChild(block);
    });
}

function renderProcesses() {
    let processList = document.getElementById("processList");
    processList.innerHTML = "";

    processes.forEach(function(p) {
        let row = document.createElement("div");
        row.className = "process-row";

        let info = document.createElement("span");
        info.className = "process-info";
        info.textContent = p.pid + " - " + p.size + " MB";

        let badge = document.createElement("span");
        badge.className = "badge " + (p.location === "ram" ? "badge-ram" : "badge-disk");
        badge.textContent = p.location === "ram" ? "RAM" : "DISK";

        let btn = document.createElement("button");
        if (p.location === "disk") {
            btn.className = "btn btn-primary";
            btn.textContent = "Load to RAM";
            btn.addEventListener("click", function() { loadToRAM(p.pid); });
        } else {
            btn.className = "btn btn-secondary";
            btn.textContent = "Swap Out";
            btn.addEventListener("click", function() { swapOut(p.pid); });
        }

        row.appendChild(info);
        row.appendChild(badge);
        row.appendChild(btn);
        processList.appendChild(row);
    });
}

document.getElementById("runFifo").addEventListener("click", function() {
    let output = document.getElementById("pageOutput");
    output.innerHTML = "";

    let raw = document.getElementById("pageString").value.trim();
    let frames = Number(document.getElementById("frameCount").value);

    if (raw === "") {
        alert("Please enter a page reference string.");
        return;
    }

    let pages = raw.split(/[\s,]+/).map(Number);

    if (pages.some(isNaN) || pages.some(function(n) { return n < 0; })) {
        alert("Page reference string must contain only numbers (e.g. 1 2 3 4 1 2 5).");
        return;
    }

    if (isNaN(frames) || frames < 1 || frames > 10) {
        alert("Number of frames must be between 1 and 10.");
        return;
    }

    let fifoState = [];
    let hits = 0, faults = 0;
    let tableHTML = '<table class="page-table"><tr><th>Ref</th>';

    for (let f = 0; f < frames; f++) {
        tableHTML += "<th>F" + (f + 1) + "</th>";
    }

    tableHTML += "<th>Hit / Fault</th></tr>";

    for (let i = 0; i < pages.length; i++) {
        let page = pages[i];
        let isHit = fifoState.includes(page);

        if (isHit) {
            hits++;
            tableHTML += '<td class="ref hit">' + page + "</td>";
        } else {
            faults++;

            if (fifoState.length === frames) {
                fifoState.shift();
            }

            fifoState.push(page);
            tableHTML += '<td class="ref fault">' + page + "</td>";
        }

        for (let f = 0; f < frames; f++) {
            if (f < fifoState.length) {
                tableHTML += "<td>" + fifoState[f] + "</td>";
            } else {
                tableHTML += '<td class="empty-frame">-</td>';
            }
        }

        tableHTML += '<td class="' + (isHit ? "hit" : "fault") + '">' +
                     (isHit ? "Hit" : "Fault") + "</td></tr>";
    }

    tableHTML += "</table>";

    output.innerHTML = tableHTML +
        '<p class="page-summary">Page Faults: <strong>' + faults +
        '</strong> &nbsp;|&nbsp; Page Hits: <strong>' + hits +
        '</strong> &nbsp;|&nbsp; Miss Ratio: <strong>' +
        (faults / pages.length * 100).toFixed(1) + '%</strong></p>';
});

updateUsage();
renderProcesses();
renderCompletedProcesses();
