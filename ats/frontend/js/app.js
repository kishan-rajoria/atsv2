// Configuration
const API_BASE_URL = 'https://your-backend-url.com'; // Replace with your actual backend URL

// Audit log system
const auditLog = [];
function addAuditLog(action) {
    const now = new Date();
    auditLog.unshift(`[${now.toLocaleString()}] ${action}`);
    renderAuditLog();
}
function renderAuditLog() {
    const logDiv = document.getElementById('auditLog');
    logDiv.innerHTML = '<b>Audit Log</b><br>' + auditLog.slice(0, 30).map(e => `<div>${e}</div>`).join('');
}
document.getElementById('toggleAuditLog').onclick = function() {
    const logDiv = document.getElementById('auditLog');
    if (logDiv.style.display === 'none') {
        logDiv.style.display = 'block';
        this.textContent = 'Hide Audit Log';
    } else {
        logDiv.style.display = 'none';
        this.textContent = 'Show Audit Log';backend
    }
};
// Notification system
function showNotification(message) {
    const bar = document.getElementById('notificationBar');
    bar.textContent = message;
    bar.style.display = 'block';
    setTimeout(() => {
        bar.style.display = 'none';
    }, 3500);
}
// Simple in-memory storage for demo
const candidates = [];
const clients = [];
const tracking = [];

// Candidate Form
const candidateForm = document.getElementById('candidateForm');
candidateForm.onsubmit = async function(e) {
    e.preventDefault();
    const formData = new FormData(candidateForm);
    const name = formData.get('name').trim();
    const email = formData.get('email').trim().toLowerCase();
    const resume = formData.get('resume') ? formData.get('resume').name : '';
    // Check for duplicate by email or resume
    const duplicate = candidates.some(c => c.email.trim().toLowerCase() === email || (resume && c.resume === resume));
    if (duplicate) {
        alert('A candidate with the same email or resume already exists.');
        return;
    }
    const candidate = {
        name: name,
        email: email,
        phone: formData.get('phone'),
        location: formData.get('location'),
        position: formData.get('position') || '',
        skills: formData.get('skills') || '',
        resume: resume,
        notes: formData.get('notes') || ''
    };

    candidates.push(candidate);
    renderCandidates();
    updateCandidateDropdown();
    candidateForm.reset();

    showNotification('Candidate registered successfully!');
    addAuditLog(`Candidate registered: ${candidate.name} (${candidate.email})`);

    // Send to backend as CSV row
    await fetch(`${API_BASE_URL}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            candidate_name: candidate.name,
            email: candidate.email,
            phone: candidate.phone,
            location: candidate.location,
            position: candidate.position,
            skills: candidate.skills,
            resume_file: candidate.resume,
            client_name: '',
            client_email: '',
            client_location: '',
            status: '',
            date: '',
            candidate_notes: candidate.notes,
            tracking_notes: ''
        })
    });
};

function renderCandidates(filtered) {
    const list = document.getElementById('candidateList');
    const data = filtered || candidates;
    list.innerHTML = '<h3>Registered Candidates</h3>' + data.map(c => `<div><b>${c.name}</b> (${c.email}) - ${c.location} | Position: ${c.position} | Skills: ${c.skills} | Resume: ${c.resume}${c.notes ? `<br><span style='color:#555;'>Notes: ${c.notes}</span>` : ''}</div>`).join('');
}

document.getElementById('applyFilter').onclick = function() {
    const nameVal = document.getElementById('filterName').value.trim().toLowerCase();
    const positionVal = document.getElementById('filterPosition').value.trim().toLowerCase();
    const skillsVal = document.getElementById('filterSkills').value.trim().toLowerCase();
    const filtered = candidates.filter(c => {
        const nameMatch = !nameVal || c.name.toLowerCase().includes(nameVal);
        const positionMatch = !positionVal || (c.position && c.position.toLowerCase().includes(positionVal));
        const skillsMatch = !skillsVal || c.skills.toLowerCase().includes(skillsVal);
        return nameMatch && positionMatch && skillsMatch;
    });
    renderCandidates(filtered);
};

function updateCandidateDropdown() {
    const datalist = document.getElementById('candidateListDatalist');
    if (!datalist) return;
    datalist.innerHTML = candidates.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
}

// Client Form
const clientForm = document.getElementById('clientForm');
clientForm.onsubmit = function(e) {
    e.preventDefault();
    const formData = new FormData(clientForm);
    const client = {
        name: formData.get('clientName'),
        email: formData.get('contactEmail'),
        location: formData.get('clientLocation')
    };
    clients.push(client);
    renderClients();
    updateClientDropdown();
    clientForm.reset();
};

function renderClients() {
    const list = document.getElementById('clientList');
    list.innerHTML = '<h3>Registered Clients</h3>' + clients.map(c => `<div><b>${c.name}</b> (${c.email}) - ${c.location}</div>`).join('');
}

function updateClientDropdown() {
    const datalist = document.getElementById('clientListDatalist');
    if (!datalist) return;
    datalist.innerHTML = clients.map(c => `<option value="${c.name}">${c.name}</option>`).join('');
}

// Tracking Form
const trackingForm = document.getElementById('trackingForm');
trackingForm.onsubmit = async function(e) {
    e.preventDefault();
    if (candidates.length === 0 || clients.length === 0) {
        alert('Please register at least one candidate and one client before tracking.');
        return;
    }
    const formData = new FormData(trackingForm);
    const candidateName = formData.get('trackCandidate');
    const clientName = formData.get('trackClient');
    const candidateExists = candidates.some(c => c.name === candidateName);
    const clientExists = clients.some(c => c.name === clientName);
    if (!candidateExists) {
        alert('Selected candidate is not registered.');
        return;
    }
    if (!clientExists) {
        alert('Selected client is not registered.');
        return;
    }
    const record = {
        candidate: candidateName,
        client: clientName,
        status: formData.get('status'),
        date: formData.get('trackDate'),
        notes: formData.get('trackNotes') || ''
    };

    tracking.push(record);
    renderTracking();
    trackingForm.reset();

    // Notification logic
    if (record.status === 'interview') {
        showNotification(`Interview scheduled for ${record.candidate} with ${record.client} on ${record.date}`);
        addAuditLog(`Interview scheduled: ${record.candidate} with ${record.client} on ${record.date}`);
    } else if (record.status === 'selected' || record.status === 'rejected') {
        showNotification(`Status changed for ${record.candidate}: ${record.status}`);
        addAuditLog(`Status changed for ${record.candidate}: ${record.status}`);
    } else {
        showNotification(`Candidate tracking updated for ${record.candidate}`);
        addAuditLog(`Tracking updated for ${record.candidate} (${record.status})`);
    }

    // Find candidate and client details
    const candidateObj = candidates.find(c => c.name === candidateName) || {};
    const clientObj = clients.find(c => c.name === clientName) || {};

    // Send to backend as CSV row
    await fetch(`${API_BASE_URL}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            candidate_name: candidateObj.name || candidateName,
            email: candidateObj.email || '',
            phone: candidateObj.phone || '',
            location: candidateObj.location || '',
            position: candidateObj.position || '',
            skills: candidateObj.skills || '',
            resume_file: candidateObj.resume || '',
            client_name: clientObj.name || clientName,
            client_email: clientObj.email || '',
            client_location: clientObj.location || '',
            status: record.status,
            date: record.date,
            candidate_notes: candidateObj.notes || '',
            tracking_notes: record.notes || ''
        })
    });
};

function renderTracking() {
    const list = document.getElementById('trackingList');
    list.innerHTML = '<h3>Tracking Records</h3>' + tracking.map(t => `<div><b>${t.candidate}</b> for <b>${t.client}</b>: <span>${t.status}</span>${t.date ? ' on <span>' + t.date + '</span>' : ''}${t.notes ? `<br><span style='color:#555;'>Notes: ${t.notes}</span>` : ''}</div>`).join('');
}

// Initialize dropdowns on page load
window.addEventListener('DOMContentLoaded', () => {
    updateCandidateDropdown();
    updateClientDropdown();
});