const gridElement = document.getElementById('grid');
const perceptsElement = document.getElementById('percepts');
const stepsElement = document.getElementById('inferenceSteps');
const kbListElement = document.getElementById('kbList');
const startBtn = document.getElementById('startBtn');

let rows, cols;
let agentPos = { x: 0, y: 0 };
let wumpusPos = { x: -1, y: -1 };
let pits = [];
let inferenceSteps = 0;
let visitedCells = new Set();
let hazardMap = new Map();
let kbCNF = [];

startBtn.addEventListener('click', initGame);

function initGame() {
    rows = parseInt(document.getElementById('gridRows').value);
    cols = parseInt(document.getElementById('gridCols').value);
    
    gridElement.style.gridTemplateColumns = `repeat(${cols}, 60px)`;
    gridElement.style.gridTemplateRows = `repeat(${rows}, 60px)`;
    
    agentPos = { x: 0, y: 0 };
    kbCNF = []; 
    hazardMap = new Map();
    pits = [];
    inferenceSteps = 0;
    visitedCells = new Set();
    kbListElement.innerHTML = '';
    updateSteps();

    placeHazards();
    createGrid();
    updateGame();
}

function placeHazards() {
    wumpusPos = getRandomPos(true);
    const numPits = Math.max(1, Math.floor((rows * cols) * 0.15));
    
    for (let i = 0; i < numPits; i++) {
        let pitPos = getRandomPos(false);
        if (pitPos) pits.push(pitPos);
    }
}

function getRandomPos(isWumpus) {
    let x, y;
    let attempts = 0;
    do {
        x = Math.floor(Math.random() * rows);
        y = Math.floor(Math.random() * cols);
        attempts++;
        if (attempts > 100) return null;
    } while (
        (x === 0 && y === 0) || 
        (!isWumpus && wumpusPos.x === x && wumpusPos.y === y) ||
        pits.some(p => p.x === x && p.y === y)
    );
    return { x, y };
}

function createGrid() {
    gridElement.innerHTML = '';
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.id = `cell-${r}-${c}`;
            gridElement.appendChild(cell);
        }
    }
}

function updateGame() {
    const key = `${agentPos.x},${agentPos.y}`;
    visitedCells.add(key);
    
    if (checkDeath(agentPos.x, agentPos.y)) {
        renderGrid(); 
        setTimeout(() => alert("Game Over! The agent died."), 100);
        return;
    }

    const currentPercepts = getPercepts(agentPos.x, agentPos.y);
    perceptsElement.textContent = currentPercepts.length > 0 ? currentPercepts.join(', ') : 'None';
    
    tellKB(agentPos.x, agentPos.y, currentPercepts);
    renderGrid();
}

function renderGrid() {
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = document.getElementById(`cell-${r}-${c}`);
            cell.className = 'cell';
            cell.textContent = '';
            
            const posKey = `${r},${c}`;

            if (visitedCells.has(posKey)) {
                cell.classList.add('safe');
            }
            
            if (hazardMap.has(posKey)) {
                const h = hazardMap.get(posKey);
                if (h.pit || h.wumpus) {
                    cell.classList.add('hazard'); 
                    cell.textContent = h.pit ? 'P' : 'W'; 
                }
            }

            if (agentPos.x === r && agentPos.y === c) {
                cell.classList.add('agent');
                cell.textContent = 'A';
            }
        }
    }
}

function getPercepts(x, y) {
    let percepts = [];
    const neighbors = getNeighbors(x, y);
    
    for (const n of neighbors) {
        if (n.x === wumpusPos.x && n.y === wumpusPos.y) {
            if (!percepts.includes('Stench')) percepts.push('Stench');
        }
        if (pits.some(p => p.x === n.x && p.y === n.y)) {
            if (!percepts.includes('Breeze')) percepts.push('Breeze');
        }
    }
    return percepts;
}

function getNeighbors(x, y) {
    const neighbors = [];
    if (x > 0) neighbors.push({x: x - 1, y: y});
    if (x < rows - 1) neighbors.push({x: x + 1, y: y});
    if (y > 0) neighbors.push({x: x, y: y - 1});
    if (y < cols - 1) neighbors.push({x: x, y: y + 1});
    return neighbors;
}

function tellKB(x, y, percepts) {
    addClause([`~P_${x}_${y}`], `~P_${x}_${y}`);
    addClause([`~W_${x}_${y}`], `~W_${x}_${y}`);
    
    const neighbors = getNeighbors(x, y);
    const nCoords = neighbors.map(n => `${n.x}_${n.y}`);
    
    if (!percepts.includes('Breeze')) {
        addClause([`~B_${x}_${y}`], `~B_${x}_${y}`);
        nCoords.forEach(c => addClause([`~P_${c}`], `~P_${c}`));
    } else {
        let breezeClause = nCoords.map(c => `P_${c}`);
        addClause(breezeClause, `B_${x}_${y} => (${breezeClause.join(' v ')})`);
    }
    
    if (!percepts.includes('Stench')) {
        addClause([`~S_${x}_${y}`], `~S_${x}_${y}`);
        nCoords.forEach(c => addClause([`~W_${c}`], `~W_${c}`));
    } else {
        let stenchClause = nCoords.map(c => `W_${c}`);
        addClause(stenchClause, `S_${x}_${y} => (${stenchClause.join(' v ')})`);
    }
}

function addClause(clauseArray, displayString) {
    kbCNF.push(clauseArray);
    
    const li = document.createElement('li');
    li.textContent = displayString;
    kbListElement.appendChild(li);
    kbListElement.scrollTop = kbListElement.scrollHeight; 
}

function updateSteps() {
    stepsElement.textContent = inferenceSteps;
}

function checkDeath(x, y) {
    if (wumpusPos.x === x && wumpusPos.y === y) return true;
    if (pits.some(p => p.x === x && p.y === y)) return true;
    return false;
}

function askKB(targetX, targetY) {
    const safeFromPit = proveResolution(`~P_${targetX}_${targetY}`);
    const safeFromWumpus = proveResolution(`~W_${targetX}_${targetY}`);

    if (proveResolution(`P_${targetX}_${targetY}`)) {
        let h = hazardMap.get(`${targetX},${targetY}`) || {pit: false, wumpus: false};
        h.pit = true;
        hazardMap.set(`${targetX},${targetY}`, h);
    }
    if (proveResolution(`W_${targetX}_${targetY}`)) {
        let h = hazardMap.get(`${targetX},${targetY}`) || {pit: false, wumpus: false};
        h.wumpus = true;
        hazardMap.set(`${targetX},${targetY}`, h);
    }

    return safeFromPit && safeFromWumpus; 
}

function proveResolution(queryLiteral) {
    inferenceSteps += 1;
    updateSteps();

    let negatedQuery = queryLiteral.startsWith('~') ? queryLiteral.substring(1) : `~${queryLiteral}`;
    
    let clauses = JSON.parse(JSON.stringify(kbCNF));
    clauses.push([negatedQuery]);

    let newClausesAdded = true;
    while (newClausesAdded) {
        newClausesAdded = false;
        
        let unitClauses = clauses.filter(c => c.length === 1).map(c => c[0]);
        
        for (let unit of unitClauses) {
            let opposite = unit.startsWith('~') ? unit.substring(1) : `~${unit}`;
            if (unitClauses.includes(opposite)) {
                return true; 
            }
        }

        for (let i = 0; i < clauses.length; i++) {
            let clause = clauses[i];
            if (clause.length > 1) {
                for (let unit of unitClauses) {
                    let opposite = unit.startsWith('~') ? unit.substring(1) : `~${unit}`;
                    if (clause.includes(opposite)) {
                        let resolvent = clause.filter(lit => lit !== opposite);
                        
                        if (!clauses.some(c => JSON.stringify(c) === JSON.stringify(resolvent))) {
                            clauses.push(resolvent);
                            newClausesAdded = true;
                        }
                    }
                }
            }
        }
    }
    
    return false; 
}

document.addEventListener('keydown', (e) => {
    let newX = agentPos.x;
    let newY = agentPos.y;

    if (e.key === 'ArrowUp' && agentPos.x > 0) newX--;
    if (e.key === 'ArrowDown' && agentPos.x < rows - 1) newX++;
    if (e.key === 'ArrowLeft' && agentPos.y > 0) newY--;
    if (e.key === 'ArrowRight' && agentPos.y < cols - 1) newY++;

    if (newX !== agentPos.x || newY !== agentPos.y) {
        if (askKB(newX, newY)) {
            agentPos = { x: newX, y: newY };
            updateGame();
        } else {
            alert(`KB cannot prove cell (${newX},${newY}) is safe! Agent refuses to move.`);
        }
    }
});

initGame();