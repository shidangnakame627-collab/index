let distances = JSON.parse(localStorage.getItem("distances")) || [350,700,1750,3500];

let records = JSON.parse(localStorage.getItem("records")) || {};

let chart;

const distanceSelect = document.getElementById("distanceSelect");

function init() {

    updateDistanceOptions();

    distanceSelect.addEventListener("change", () => {
        createLapInputs();
        renderAll();
    });

    document.getElementById("darkModeBtn").addEventListener("click", toggleDarkMode);

    if(localStorage.getItem("darkMode") === "true") {
        document.body.classList.add("dark");
    }

    createLapInputs();
    renderAll();

    if("serviceWorker" in navigator) {
        navigator.serviceWorker.register("service-worker.js");
    }
}

function updateDistanceOptions() {

    distanceSelect.innerHTML = "";

    distances.forEach(d => {
        const option = document.createElement("option");
        option.value = d;
        option.textContent = d + "m";
        distanceSelect.appendChild(option);

        if(!records[d]) {
            records[d] = [];
        }
    });

    saveStorage();
}

function addDistance() {

    const value = Number(document.getElementById("newDistance").value);

    if(!value || distances.includes(value)) return;

    distances.push(value);

    updateDistanceOptions();

    saveStorage();
}

function createLapInputs() {

    const distance = Number(distanceSelect.value);

    const lapContainer = document.getElementById("lapInputs");

    lapContainer.innerHTML = "<h3>ラップタイム</h3>";

    const laps = Math.ceil(distance / 350);

    for(let i=0;i<laps;i++) {

        const input = document.createElement("input");

        let lapDistance = 350;

        if(i === laps - 1) {
            const remain = distance - (350 * i);
            lapDistance = remain;
        }

        input.type = "number";
        input.step = "0.01";
        input.placeholder = `${i+1}周目 (${lapDistance}m)`;
        input.className = "lapInput";

        lapContainer.appendChild(input);
    }
}

function saveRecord() {

    const distance = Number(distanceSelect.value);
    const time = Number(document.getElementById("recordTime").value);
    const date = document.getElementById("recordDate").value;
    const memo = document.getElementById("memo").value;

    const lapInputs = document.querySelectorAll(".lapInput");

    const laps = [];

    lapInputs.forEach(input => {
        laps.push(Number(input.value || 0));
    });

    const speed = (distance / time).toFixed(2);

    const record = {
        id: Date.now(),
        date,
        time,
        memo,
        laps,
        speed
    };

    records[distance].push(record);

    records[distance].sort((a,b)=> new Date(b.date)-new Date(a.date));

    saveStorage();

    renderAll();

    document.getElementById("recordTime").value = "";
    document.getElementById("memo").value = "";

    createLapInputs();
}

function renderAll() {

    renderBest();
    renderRanking();
    renderMonthlyAverage();
    renderRecords();
    renderChart();
}

function renderBest() {

    const distance = Number(distanceSelect.value);

    const list = records[distance];

    if(list.length === 0) {
        document.getElementById("bestRecord").innerHTML = "なし";
        return;
    }

    const best = [...list].sort((a,b)=>a.time-b.time)[0];

    document.getElementById("bestRecord").innerHTML = `
        ${best.time} 秒<br>
        ${best.date}
    `;
}

function renderRanking() {

    const distance = Number(distanceSelect.value);

    const list = [...records[distance]].sort((a,b)=>a.time-b.time);

    let html = "";

    list.forEach((r,index)=>{
        html += `
            <div>
                ${index+1}位 : ${r.time} 秒
            </div>
        `;
    });

    document.getElementById("ranking").innerHTML = html;
}

function renderMonthlyAverage() {

    const distance = Number(distanceSelect.value);

    const list = records[distance];

    const map = {};

    list.forEach(r=>{

        const month = r.date.slice(0,7);

        if(!map[month]) {
            map[month] = [];
        }

        map[month].push(r.time);
    });

    let html = "";

    for(const month in map) {

        const avg = (
            map[month].reduce((a,b)=>a+b,0) / map[month].length
        ).toFixed(2);

        html += `<div>${month} : ${avg} 秒</div>`;
    }

    document.getElementById("monthlyAverage").innerHTML = html;
}

function renderRecords() {

    const distance = Number(distanceSelect.value);

    const list = records[distance];

    let html = "";

    list.forEach(r=>{

        html += `
            <div class="record-card">
                <strong>${r.time} 秒</strong><br>
                日付 : ${r.date}<br>
                <div class="speed">平均速度 : ${r.speed} m/s</div>
                メモ : ${r.memo}<br>
                ラップ : ${r.laps.join(" / ")}<br><br>

                <button onclick="editRecord(${r.id})">編集</button>
                <button onclick="deleteRecord(${r.id})">削除</button>
            </div>
        `;
    });

    document.getElementById("recordList").innerHTML = html;
}

function editRecord(id) {

    const distance = Number(distanceSelect.value);

    const target = records[distance].find(r=>r.id===id);

    if(!target) return;

    const newTime = prompt("新しいタイム", target.time);

    if(newTime === null) return;

    target.time = Number(newTime);

    target.speed = (distance / target.time).toFixed(2);

    saveStorage();
    renderAll();
}

function deleteRecord(id) {

    const distance = Number(distanceSelect.value);

    records[distance] = records[distance].filter(r=>r.id!==id);

    saveStorage();
    renderAll();
}

function renderChart() {

    const distance = Number(distanceSelect.value);

    const list = [...records[distance]].sort((a,b)=>new Date(a.date)-new Date(b.date));

    const labels = list.map(r=>r.date);
    const data = list.map(r=>r.time);

    const best = Math.min(...data);

    const bestLine = data.map(()=>best);

    const ctx = document.getElementById("recordChart");

    if(chart) {
        chart.destroy();
    }

    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [
                {
                    label: "タイム",
                    data
                },
                {
                    label: "PB",
                    data: bestLine
                }
            ]
        }
    });
}

function exportJSON() {

    const data = {
        distances,
        records
    };

    const blob = new Blob([
        JSON.stringify(data)
    ], {
        type: "application/json"
    });

    downloadFile(blob, "rikujou_record.json");
}

function exportCSV() {

    let csv = "distance,date,time,speed,memo,laps\n";

    for(const distance in records) {

        records[distance].forEach(r=>{

            csv += `${distance},${r.date},${r.time},${r.speed},${r.memo},${r.laps.join("|")}\n`;
        });
    }

    const blob = new Blob([csv], {type:"text/csv"});

    downloadFile(blob, "rikujou_record.csv");
}

function importJSON() {

    const file = document.getElementById("importFile").files[0];

    if(!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {

        const data = JSON.parse(e.target.result);

        distances = data.distances;
        records = data.records;

        saveStorage();

        updateDistanceOptions();
        renderAll();
    }

    reader.readAsText(file);
}

function downloadFile(blob, filename) {

    const a = document.createElement("a");

    a.href = URL.createObjectURL(blob);
    a.download = filename;

    a.click();
}

function toggleDarkMode() {

    document.body.classList.toggle("dark");

    localStorage.setItem(
        "darkMode",
        document.body.classList.contains("dark")
    );
}

function saveStorage() {

    localStorage.setItem("distances", JSON.stringify(distances));
    localStorage.setItem("records", JSON.stringify(records));
}

init();


