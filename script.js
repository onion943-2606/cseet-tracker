// Data structure
let subjects = [
    { name: "Business Communication", icon: "fa-comments", chapters: [] },
    { name: "Accounting", icon: "fa-calculator", chapters: [] },
    { name: "Law", icon: "fa-gavel", chapters: [] },
    { name: "Economics", icon: "fa-chart-line", chapters: [] }
];

let chapterStatus = {}; // "Subject:Chapter": true/false
let studyLogs = [];
let mockTests = [];

let currentEditingSubject = null;

// Load data from localStorage
function loadData() {
    const storedSubjects = localStorage.getItem("cseet_subjects");
    if (storedSubjects) subjects = JSON.parse(storedSubjects);
    
    const storedStatus = localStorage.getItem("cseet_chapterStatus");
    if (storedStatus) chapterStatus = JSON.parse(storedStatus);
    
    const storedLogs = localStorage.getItem("cseet_studyLogs");
    if (storedLogs) studyLogs = JSON.parse(storedLogs);
    
    const storedMocks = localStorage.getItem("cseet_mockTests");
    if (storedMocks) mockTests = JSON.parse(storedMocks);
}

function saveAll() {
    localStorage.setItem("cseet_subjects", JSON.stringify(subjects));
    localStorage.setItem("cseet_chapterStatus", JSON.stringify(chapterStatus));
    localStorage.setItem("cseet_studyLogs", JSON.stringify(studyLogs));
    localStorage.setItem("cseet_mockTests", JSON.stringify(mockTests));
}

// Add default chapters if empty
function addDefaultChapters() {
    const defaultChapters = {
        "Business Communication": ["Business Letters", "Report Writing", "Comprehension", "Oral Communication", "Presentation Skills"],
        "Accounting": ["Journal Entries", "Ledger & Trial Balance", "Final Accounts", "Rectification of Errors", "Accounting Basics"],
        "Law": ["Indian Contract Act", "Tort Law", "Company Law Basics", "Legal Terminology", "Constitutional Law"],
        "Economics": ["Demand & Supply", "Market Structures", "National Income", "Fiscal Policy", "Monetary Policy"]
    };
    
    subjects.forEach(subj => {
        if (subj.chapters.length === 0 && defaultChapters[subj.name]) {
            subj.chapters = defaultChapters[subj.name];
            subj.chapters.forEach(chapter => {
                const key = `${subj.name}:${chapter}`;
                if (chapterStatus[key] === undefined) chapterStatus[key] = false;
            });
        }
    });
    saveAll();
}

// Calculate subject progress
function getSubjectProgress(subj) {
    if (subj.chapters.length === 0) return 0;
    let done = 0;
    subj.chapters.forEach(chapter => {
        const key = `${subj.name}:${chapter}`;
        if (chapterStatus[key]) done++;
    });
    return (done / subj.chapters.length) * 100;
}

// Render subjects grid
function renderSubjects() {
    const grid = document.getElementById("subjectsGrid");
    grid.innerHTML = "";
    let totalChapters = 0;
    let totalDone = 0;
    
    subjects.forEach(subj => {
        const progress = getSubjectProgress(subj);
        const doneCount = subj.chapters.filter(ch => chapterStatus[`${subj.name}:${ch}`]).length;
        totalChapters += subj.chapters.length;
        totalDone += doneCount;
        
        const card = document.createElement("div");
        card.className = "subject-card";
        card.innerHTML = `
            <div class="subject-header">
                <div class="subject-name">
                    <i class="fas ${subj.icon}"></i>
                    <span>${subj.name}</span>
                </div>
                <button class="edit-chapters" data-subject="${subj.name}">
                    <i class="fas fa-pen"></i> Manage
                </button>
            </div>
            <div class="progress-bar-container">
                <div class="progress-fill" style="width: ${progress}%"></div>
            </div>
            <div class="percent-text">${Math.round(progress)}% (${doneCount}/${subj.chapters.length})</div>
            <div class="chapters-container" id="chapters-${subj.name.replace(/\s/g, '')}">
                ${subj.chapters.map(chapter => `
                    <div class="chapter-item">
                        <input type="checkbox" data-subject="${subj.name}" data-chapter="${chapter}" 
                            ${chapterStatus[`${subj.name}:${chapter}`] ? "checked" : ""}>
                        <label>${chapter}</label>
                        <button class="delete-chapter" data-subject="${subj.name}" data-chapter="${chapter}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `).join('')}
            </div>
        `;
        grid.appendChild(card);
    });
    
    // Update stats
    document.getElementById("totalProgress").innerText = totalChapters === 0 ? "0%" : Math.round((totalDone/totalChapters)*100)+"%";
    document.getElementById("topicsDone").innerText = totalDone;
    document.getElementById("totalTopics").innerText = `/${totalChapters}`;
    
    const totalHours = studyLogs.reduce((sum, log) => sum + log.hours, 0);
    document.getElementById("totalHours").innerText = totalHours;
    
    // Attach event listeners
    document.querySelectorAll('.edit-chapters').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const subjectName = btn.getAttribute('data-subject');
            openChapterModal(subjectName);
        });
    });
    
    document.querySelectorAll('.chapter-item input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const subject = cb.getAttribute('data-subject');
            const chapter = cb.getAttribute('data-chapter');
            const key = `${subject}:${chapter}`;
            chapterStatus[key] = cb.checked;
            saveAll();
            renderSubjects();
            updateDashboardStats();
        });
    });
    
    document.querySelectorAll('.delete-chapter').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const subjectName = btn.getAttribute('data-subject');
            const chapterName = btn.getAttribute('data-chapter');
            deleteChapter(subjectName, chapterName);
        });
    });
}

function updateDashboardStats() {
    let totalChapters = 0, totalDone = 0;
    subjects.forEach(subj => {
        totalChapters += subj.chapters.length;
        totalDone += subj.chapters.filter(ch => chapterStatus[`${subj.name}:${ch}`]).length;
    });
    document.getElementById("totalProgress").innerText = totalChapters === 0 ? "0%" : Math.round((totalDone/totalChapters)*100)+"%";
    document.getElementById("topicsDone").innerText = totalDone;
    const totalHours = studyLogs.reduce((sum, log) => sum + log.hours, 0);
    document.getElementById("totalHours").innerText = totalHours;
    renderMocks();
}

// Chapter management
function openChapterModal(subjectName) {
    currentEditingSubject = subjectName;
    const subject = subjects.find(s => s.name === subjectName);
    document.getElementById("modalSubjectName").innerHTML = `<i class="fas ${subject.icon}"></i> ${subject.name}`;
    
    const chaptersList = document.getElementById("modalChaptersList");
    chaptersList.innerHTML = "";
    
    subject.chapters.forEach((chapter, idx) => {
        const div = document.createElement("div");
        div.className = "chapter-item";
        div.innerHTML = `
            <span style="flex:1">${chapter}</span>
            <button class="delete-chapter-modal" data-chapter="${chapter}">
                <i class="fas fa-trash"></i>
            </button>
        `;
        chaptersList.appendChild(div);
    });
    
    document.getElementById("chapterModal").style.display = "block";
    
    document.querySelectorAll('.delete-chapter-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            const chapter = btn.getAttribute('data-chapter');
            deleteChapter(subjectName, chapter);
            openChapterModal(subjectName);
        });
    });
}

function deleteChapter(subjectName, chapterName) {
    const subject = subjects.find(s => s.name === subjectName);
    const index = subject.chapters.indexOf(chapterName);
    if (index > -1) {
        subject.chapters.splice(index, 1);
        delete chapterStatus[`${subjectName}:${chapterName}`];
        saveAll();
        renderSubjects();
    }
}

// Add new chapter
document.getElementById("addChapterBtn")?.addEventListener("click", () => {
    const newChapter = document.getElementById("newChapterName").value.trim();
    if (newChapter && currentEditingSubject) {
        const subject = subjects.find(s => s.name === currentEditingSubject);
        if (!subject.chapters.includes(newChapter)) {
            subject.chapters.push(newChapter);
            chapterStatus[`${currentEditingSubject}:${newChapter}`] = false;
            saveAll();
            renderSubjects();
            openChapterModal(currentEditingSubject);
            document.getElementById("newChapterName").value = "";
        } else {
            alert("Chapter already exists!");
        }
    }
});

// Study logs
function renderStudyLogs() {
    const container = document.getElementById("logList");
    if (studyLogs.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#667788;">No study entries yet. Add your first session!</div>';
        return;
    }
    container.innerHTML = "";
    studyLogs.slice().reverse().forEach((log, idx) => {
        const div = document.createElement("div");
        div.className = "log-item";
        div.innerHTML = `
            <div class="log-info">
                <span class="log-date">${log.date}</span>
                <span><i class="fas fa-book"></i> ${log.subject}</span>
                <span><i class="fas fa-clock"></i> ${log.hours} hrs</span>
            </div>
            <button class="delete-log" data-index="${studyLogs.length - 1 - idx}">
                <i class="fas fa-trash"></i>
            </button>
        `;
        container.appendChild(div);
    });
    
    document.querySelectorAll('.delete-log').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.getAttribute('data-index'));
            studyLogs.splice(idx, 1);
            saveAll();
            renderStudyLogs();
            updateDashboardStats();
        });
    });
}

// Mock tests
function renderMocks() {
    const tbody = document.getElementById("mockTbody");
    if (mockTests.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#667788;">No mock tests recorded</td></tr>';
        document.getElementById("bestMock").innerText = "-";
        document.getElementById("latestMock").innerText = "-";
        return;
    }
    
    tbody.innerHTML = "";
    const scores = mockTests.map(m => m.score);
    const best = Math.max(...scores);
    const latest = mockTests[mockTests.length - 1].score;
    document.getElementById("bestMock").innerText = `${best}/100`;
    document.getElementById("latestMock").innerText = `${latest}/100`;
    
    const avg = (scores.reduce((a,b) => a + b, 0) / scores.length).toFixed(1);
    document.getElementById("avgMock").innerHTML = avg;
    
    mockTests.slice().reverse().forEach((mock, idx) => {
        const row = tbody.insertRow();
        row.insertCell(0).innerText = mock.date;
        row.insertCell(1).innerHTML = `<span style="color:#00d4ff; font-weight:600;">${mock.score}/100</span>`;
        const delCell = row.insertCell(2);
        const delBtn = document.createElement("button");
        delBtn.className = "delete-mock";
        delBtn.innerHTML = '<i class="fas fa-trash"></i>';
        delBtn.onclick = () => {
            const originalIdx = mockTests.length - 1 - idx;
            mockTests.splice(originalIdx, 1);
            saveAll();
            renderMocks();
            updateDashboardStats();
        };
        delCell.appendChild(delBtn);
    });
}

// Modal handlers
document.getElementById("openLogModalBtn")?.addEventListener("click", () => {
    document.getElementById("logModal").style.display = "block";
    document.getElementById("logDate").valueAsDate = new Date();
});

document.getElementById("openMockModalBtn")?.addEventListener("click", () => {
    document.getElementById("mockModal").style.display = "block";
    document.getElementById("mockDate").valueAsDate = new Date();
});

document.getElementById("saveLogBtn")?.addEventListener("click", () => {
    const date = document.getElementById("logDate").value;
    const subject = document.getElementById("logSubject").value;
    const hours = parseFloat(document.getElementById("logHours").value);
    if (date && subject && hours > 0) {
        studyLogs.push({ date, subject, hours });
        saveAll();
        renderStudyLogs();
        updateDashboardStats();
        document.getElementById("logModal").style.display = "none";
        document.getElementById("logHours").value = "";
    } else {
        alert("Please fill all fields correctly");
    }
});

document.getElementById("saveMockBtn")?.addEventListener("click", () => {
    const date = document.getElementById("mockDate").value;
    const score = parseInt(document.getElementById("mockScore").value);
    if (date && score >= 0 && score <= 100) {
        mockTests.push({ date, score });
        saveAll();
        renderMocks();
        updateDashboardStats();
        document.getElementById("mockModal").style.display = "none";
        document.getElementById("mockScore").value = "";
    } else {
        alert("Valid date and score (0-100) required");
    }
});

// Close modals
document.querySelectorAll('.close, .close-log, .close-mock, #cancelLogBtn, #cancelMockBtn, #closeModalBtn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById("chapterModal").style.display = "none";
        document.getElementById("logModal").style.display = "none";
        document.getElementById("mockModal").style.display = "none";
    });
});

window.onclick = (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = "none";
    }
};

// Initialize
loadData();
addDefaultChapters();
renderSubjects();
renderStudyLogs();
renderMocks();