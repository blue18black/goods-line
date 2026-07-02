(() => {
    const COLS = 12, ROWS = 13, CELL = 24;
    const START_ROW = ROWS - 1;
    const START_L_COL = 5, START_R_COL = 6;
    const TOTAL_ROUNDS = 5;

    const UP = { dx: 0, dy: -1 };
    const rotateCW = d => ({ dx: -d.dy, dy: d.dx });
    const rotateCCW = d => ({ dx: d.dy, dy: -d.dx });
    const key = (x, y) => x + ',' + y;
    const inBounds = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;
    const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    // 直進区間はどちらの列も同じ歩数で進む。カーブでは内側はその場で向きを変えるだけだが、
    // 外側は「旧方向に1マス進んでから新方向に1マス進む」という2マスの遠回りをしてから
    // 内側と並び直す。これにより2列は折れ目でも常に隙間なく隣接したまま、外側だけマスが増える。
    function tryGeneratePath() {
        let dir = UP;
        let left = { x: START_L_COL, y: START_ROW };
        let right = { x: START_R_COL, y: START_ROW };
        const leftCells = [{ ...left }];
        const rightCells = [{ ...right }];
        const visited = new Set([key(left.x, left.y), key(right.x, right.y)]);

        function tryTurn(turnDir) {
            const outerIsLeft = turnDir === 'R';
            const outerPos = outerIsLeft ? left : right;
            const newDir = turnDir === 'R' ? rotateCW(dir) : rotateCCW(dir);
            const step1 = { x: outerPos.x + dir.dx, y: outerPos.y + dir.dy };
            const step2 = { x: step1.x + newDir.dx, y: step1.y + newDir.dy };
            if (!inBounds(step1.x, step1.y) || visited.has(key(step1.x, step1.y))) return false;
            if (!inBounds(step2.x, step2.y) || visited.has(key(step2.x, step2.y))) return false;
            visited.add(key(step1.x, step1.y));
            visited.add(key(step2.x, step2.y));
            if (outerIsLeft) { left = step2; leftCells.push({ ...step1 }, { ...step2 }); }
            else { right = step2; rightCells.push({ ...step1 }, { ...step2 }); }
            dir = newDir;
            return true;
        }

        const numTurns = randInt(2, 6);
        for (let t = 0; t <= numTurns; t++) {
            const segLen = randInt(2, 4);
            let moved = 0;
            for (let s = 0; s < segLen; s++) {
                const nl = { x: left.x + dir.dx, y: left.y + dir.dy };
                const nr = { x: right.x + dir.dx, y: right.y + dir.dy };
                if (!inBounds(nl.x, nl.y) || !inBounds(nr.x, nr.y) ||
                    visited.has(key(nl.x, nl.y)) || visited.has(key(nr.x, nr.y))) break;
                left = nl; right = nr;
                leftCells.push({ ...left }); rightCells.push({ ...right });
                visited.add(key(left.x, left.y)); visited.add(key(right.x, right.y));
                moved++;
            }
            if (moved === 0 && t > 0) break;
            if (t === numTurns) break;

            let turnDir = Math.random() < 0.5 ? 'L' : 'R';
            if (!tryTurn(turnDir)) {
                turnDir = turnDir === 'R' ? 'L' : 'R';
                if (!tryTurn(turnDir)) break;
            }
        }

        return { leftCells, rightCells };
    }

    function generatePath() {
        let result = tryGeneratePath();
        for (let attempt = 0; attempt < 50 && result.leftCells.length === result.rightCells.length; attempt++) {
            result = tryGeneratePath();
        }
        return result;
    }

    const svg = document.getElementById('board');
    const NS = 'http://www.w3.org/2000/svg';

    function makeCellRect(cell, cls) {
        const rect = document.createElementNS(NS, 'rect');
        rect.setAttribute('x', cell.x * CELL + 1);
        rect.setAttribute('y', cell.y * CELL + 1);
        rect.setAttribute('width', CELL - 2);
        rect.setAttribute('height', CELL - 2);
        rect.setAttribute('rx', 5);
        rect.setAttribute('class', cls);
        return rect;
    }

    function renderPath(leftCells, rightCells) {
        svg.innerHTML = '';
        const frag = document.createDocumentFragment();

        const bg = document.createElementNS(NS, 'rect');
        bg.setAttribute('x', 0);
        bg.setAttribute('y', 0);
        bg.setAttribute('width', COLS * CELL);
        bg.setAttribute('height', ROWS * CELL);
        bg.setAttribute('class', 'cell-bg');
        frag.appendChild(bg);

        leftCells.forEach(c => frag.appendChild(makeCellRect(c, 'lane-left')));
        rightCells.forEach(c => frag.appendChild(makeCellRect(c, 'lane-right')));

        const startLabel = document.createElementNS(NS, 'text');
        startLabel.setAttribute('x', (START_L_COL + 1) * CELL);
        startLabel.setAttribute('y', ROWS * CELL - 4);
        startLabel.setAttribute('class', 'start-label');
        startLabel.textContent = 'START';
        frag.appendChild(startLabel);

        const lastL = leftCells[leftCells.length - 1];
        const lastR = rightCells[rightCells.length - 1];
        const gx = ((lastL.x + lastR.x) / 2 + 0.5) * CELL;
        const gy = ((lastL.y + lastR.y) / 2 + 0.5) * CELL;

        const goalMarker = document.createElementNS(NS, 'circle');
        goalMarker.setAttribute('cx', gx);
        goalMarker.setAttribute('cy', gy);
        goalMarker.setAttribute('r', 9);
        goalMarker.setAttribute('class', 'goal-marker');
        frag.appendChild(goalMarker);

        const goalLabel = document.createElementNS(NS, 'text');
        goalLabel.setAttribute('x', gx);
        goalLabel.setAttribute('y', gy - 13 < 10 ? gy + 22 : gy - 13);
        goalLabel.setAttribute('class', 'goal-label');
        goalLabel.textContent = 'GOAL';
        frag.appendChild(goalLabel);

        svg.appendChild(frag);
    }

    const roundNumEl = document.getElementById('roundNum');
    const scoreNumEl = document.getElementById('scoreNum');
    const feedback = document.getElementById('feedback');
    const feedbackText = document.getElementById('feedbackText');
    const countsText = document.getElementById('countsText');
    const btnLeft = document.getElementById('btnLeft');
    const btnRight = document.getElementById('btnRight');
    const nextBtn = document.getElementById('nextBtn');
    const mainEl = document.getElementById('main');
    const resultOverlay = document.getElementById('resultOverlay');
    const resultScore = document.getElementById('resultScore');
    const resultList = document.getElementById('resultList');
    const retryBtn = document.getElementById('retryBtn');

    let state = { round: 0, score: 0, history: [], current: null };

    function startNewRound() {
        state.round++;
        roundNumEl.textContent = state.round;

        const path = generatePath();
        const leftCount = path.leftCells.length;
        const rightCount = path.rightCells.length;
        const correctSide = leftCount < rightCount ? 'left' : 'right';

        state.current = {
            leftCells: path.leftCells,
            rightCells: path.rightCells,
            leftCount, rightCount, correctSide,
            answered: false,
            startTime: performance.now(),
        };

        renderPath(path.leftCells, path.rightCells);

        feedback.classList.add('hidden');
        nextBtn.classList.add('hidden');
        btnLeft.disabled = false;
        btnRight.disabled = false;
    }

    function handleChoice(side) {
        const cur = state.current;
        if (!cur || cur.answered) return;
        cur.answered = true;

        const reactionMs = Math.round(performance.now() - cur.startTime);
        const isCorrect = side === cur.correctSide;
        if (isCorrect) state.score++;

        state.history.push({
            round: state.round, chosen: side, correct: cur.correctSide, isCorrect,
            leftCount: cur.leftCount, rightCount: cur.rightCount, reactionMs,
        });
        scoreNumEl.textContent = state.score;

        btnLeft.disabled = true;
        btnRight.disabled = true;

        feedback.classList.remove('hidden');
        feedbackText.textContent = isCorrect ? '正解！' : '不正解…';
        feedbackText.className = isCorrect ? 'correct' : 'incorrect';
        countsText.textContent = `左 ${cur.leftCount} マス / 右 ${cur.rightCount} マス`;

        nextBtn.textContent = state.round < TOTAL_ROUNDS ? '次のラウンド ▶' : '結果を見る ▶';
        nextBtn.classList.remove('hidden');
    }

    function showResults() {
        mainEl.classList.add('hidden');
        resultOverlay.classList.remove('hidden');
        resultScore.textContent = `${state.score} / ${TOTAL_ROUNDS} 正解`;

        resultList.innerHTML = '';
        state.history.forEach(h => {
            const li = document.createElement('li');
            li.className = h.isCorrect ? 'correct' : 'incorrect';
            const chosenJp = h.chosen === 'left' ? '左' : '右';
            const correctJp = h.correct === 'left' ? '左' : '右';
            li.textContent = `第${h.round}回: あなた=${chosenJp} / 正解=${correctJp}（左${h.leftCount}・右${h.rightCount}） ${h.isCorrect ? '✓' : '✗'}　${h.reactionMs}ms`;
            resultList.appendChild(li);
        });
    }

    btnLeft.addEventListener('click', () => handleChoice('left'));
    btnRight.addEventListener('click', () => handleChoice('right'));

    nextBtn.addEventListener('click', () => {
        if (state.round >= TOTAL_ROUNDS) showResults();
        else startNewRound();
    });

    retryBtn.addEventListener('click', () => {
        state = { round: 0, score: 0, history: [], current: null };
        scoreNumEl.textContent = '0';
        resultOverlay.classList.add('hidden');
        mainEl.classList.remove('hidden');
        startNewRound();
    });

    startNewRound();
})();
