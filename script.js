// Phase 1 - Problem model and validation functions

const SQUARE_SIZE = 3;
const CELL_COUNT = SQUARE_SIZE * SQUARE_SIZE;
const MAGIC_SUM = 15;
const EMPTY_CELL = 0;

// Define all rows, columns and diagonals.
const LINES = [
    [0, 1, 2], // First row
    [3, 4, 5], // Second row
    [6, 7, 8], // Third row

    [0, 3, 6], // First column
    [1, 4, 7], // Second column
    [2, 5, 8], // Third column

    [0, 4, 8], // Main diagonal
    [2, 4, 6]  // Secondary diagonal
];

// Create an empty square.
function createEmptySquare() {
    return new Array(CELL_COUNT).fill(EMPTY_CELL);
}

// Calculate the sum of a row, column or diagonal.
function getLineSum(square, line) {
    let sum = 0;

    for (const index of line) {
        sum += square[index];
    }

    return sum;
}

// Check whether the assigned numbers are valid and unique.
function hasValidNumbers(square) {
    if (!Array.isArray(square) || square.length !== CELL_COUNT) {
        return false;
    }

    const usedNumbers = new Set();

    for (const number of square) {
        if (!Number.isInteger(number) || number < 0 || number > CELL_COUNT) {
            return false;
        }

        if (number === EMPTY_CELL) {
            continue;
        }

        if (usedNumbers.has(number)) {
            return false;
        }

        usedNumbers.add(number);
    }

    return true;
}

// Check the partial sums of all eight lines.
function hasValidPartialSums(square) {
    for (const line of LINES) {
        const sum = getLineSum(square, line);

        const hasEmptyCell = line.some(
            index => square[index] === EMPTY_CELL
        );

        if (hasEmptyCell && sum >= MAGIC_SUM) {
            return false;
        }

        if (!hasEmptyCell && sum !== MAGIC_SUM) {
            return false;
        }
    }

    return true;
}

// Validate an incomplete configuration.
function isValidPartialSquare(square) {
    return hasValidNumbers(square) &&
           hasValidPartialSums(square);
}

// Validate a complete magic square.
function isMagicSquare(square) {
    return isValidPartialSquare(square) &&
           !square.includes(EMPTY_CELL);
}


// Phase 2 - Brute force algorithm

function solveBruteForce() {
    const square = createEmptySquare();
    const usedNumbers = new Set();
    const solutions = [];

    let attempts = 0;
    let completeConfigurations = 0;

    // Generate all possible permutations recursively.
    function generatePermutations(position) {

        // Base case: the square is complete.
        if (position === CELL_COUNT) {
            completeConfigurations++;

            if (isMagicSquare(square)) {
                solutions.push(square.slice());
            }

            return;
        }

        // Try each unused number.
        for (let number = 1; number <= CELL_COUNT; number++) {
            if (usedNumbers.has(number)) {
                continue;
            }

            square[position] = number;
            usedNumbers.add(number);
            attempts++;

            // Continue without checking partial sums.
            generatePermutations(position + 1);

            // Undo the placement.
            square[position] = EMPTY_CELL;
            usedNumbers.delete(number);
        }
    }

    // Measure the execution time.
    const startTime = performance.now();

    generatePermutations(0);

    const elapsedTimeMs = performance.now() - startTime;

    // Return the solutions and statistics.
    return {
        solutions,
        attempts,
        completeConfigurations,
        elapsedTimeMs
    };
}




// Phase 3 - Backtracking algorithm

function solveBacktracking() {
    const square = createEmptySquare();
    const usedNumbers = new Set();
    const solutions = [];

    let attempts = 0;
    let completeConfigurations = 0;
    let rejectedPlacements = 0;

    function backtrack(position) {
        // Base case: all nine cells have been filled.
        if (position === CELL_COUNT) {
            completeConfigurations++;

            if (isMagicSquare(square)) {
                solutions.push(square.slice());
            }

            return;
        }

        for (let number = 1; number <= CELL_COUNT; number++) {
            if (usedNumbers.has(number)) {
                continue;
            }

            square[position] = number;
            usedNumbers.add(number);
            attempts++;

            // Continue only if the partial sum constraints are respected.
            if (hasValidPartialSums(square)) {
                backtrack(position + 1);
            } else {
                rejectedPlacements++;
            }

            // Undo the placement before trying the next number.
            square[position] = EMPTY_CELL;
            usedNumbers.delete(number);
        }
    }

    const startTime = performance.now();

    backtrack(0);

    const elapsedTimeMs = performance.now() - startTime;

    return {
        solutions,
        attempts,
        completeConfigurations,
        rejectedPlacements,
        elapsedTimeMs
    };
}

// Phase 5 - Generate individual search steps

function* generateSearchSteps(algorithm) {
    const square = createEmptySquare();
    const usedNumbers = new Set();
    const solutions = [];

    let attempts = 0;
    let completeConfigurations = 0;
    let rejectedPlacements = 0;

    // Save the current state without changing the original square.
    function createStep(type, position) {
        return {
            type,
            position,
            square: square.slice(),
            solutions,
            attempts,
            completeConfigurations,
            rejectedPlacements
        };
    }

    function* search(position) {

        if (position === CELL_COUNT) {
            completeConfigurations++;

            if (isMagicSquare(square)) {
                solutions.push(square.slice());

                yield createStep("solution", -1);
            } else {
                yield createStep("invalid", position - 1);
            }

            return;
        }

        for (let number = 1; number <= CELL_COUNT; number++) {
            if (usedNumbers.has(number)) {
                continue;
            }

            square[position] = number;
            usedNumbers.add(number);
            attempts++;

            yield createStep("place", position);

            // Brute force checks only completed configurations.
            if (algorithm === "backtracking" &&
                !hasValidPartialSums(square)) {

                rejectedPlacements++;

                yield createStep("reject", position);

            } else {
                yield* search(position + 1);
            }

            square[position] = EMPTY_CELL;
            usedNumbers.delete(number);

            yield createStep("remove", position);
        }
    }

    yield* search(0);

    return createStep("finished", -1);
}



// Phases 4 and 5 - Graphical user interface and playback

function initializeInterface() {
    initializeTheme();
    const algorithmSelect = document.getElementById("algorithm");
    const magicGrid = document.getElementById("magic-grid");
    const solutionsGallery = document.getElementById("solutions");
    const status = document.getElementById("status");

    const playButton = document.getElementById("play-button");
    const stepButton = document.getElementById("step-button");
    const speedInput = document.getElementById("simulation-speed");
    const speedValues = [1, 25, 250, 10000];
    const speedNames = [
        "Detaliat",
        "Normal",
        "Rapid",
        "Foarte rapid"
    ];

    const numberFormat = new Intl.NumberFormat("ro-RO");
    const updateSymmetries = initializeSymmetryInterface();

    let simulation = null;
    let timer = null;

    function setText(id, value) {
        document.getElementById(id).textContent = value;
    }
    function getSimulationSpeed() {
    return speedValues[Number(speedInput.value)];
}

function updateSpeedLabel() {
    const index = Number(speedInput.value);

    const speed = numberFormat.format(getSimulationSpeed());

    setText(
        "speed-output",
        speed + " · " + speedNames[index]
    );

    speedInput.setAttribute(
        "aria-valuetext",
        speed + (index === 0 ? " pas" : " de pași") +
        " pe actualizare"
    );
}

speedInput.addEventListener("input", updateSpeedLabel);

updateSpeedLabel();

    function addBoardCell(value, className) {
        const cell = document.createElement("div");

        cell.className = className;
        cell.textContent = value;

        magicGrid.appendChild(cell);
    }

    function renderSquare(square, activeIndex = -1, activeClass = "") {
        magicGrid.replaceChildren();

        function getSumLabel(line) {
            return line.every(index => square[index] === EMPTY_CELL)
                ? "—"
                : getLineSum(square, line);
        }

        function addSum(line) {
            const sum = getSumLabel(line);

            const complete = line.every(
                index => square[index] !== EMPTY_CELL
            );

            let className = "sum";

            if (complete && sum === MAGIC_SUM) {
                className += " valid";
            } else if (complete || sum >= MAGIC_SUM) {
                className += " invalid";
            }

            addBoardCell(sum, className);
        }

        for (let row = 0; row < SQUARE_SIZE; row++) {

            for (let column = 0; column < SQUARE_SIZE; column++) {
                const index = row * SQUARE_SIZE + column;

                let className = "cell";

                if (index === activeIndex) {
                    className += " " + activeClass;
                }

                addBoardCell(square[index] || "—", className);
            }

            addSum(LINES[row]);
        }

        for (let column = 0; column < SQUARE_SIZE; column++) {
            addSum(LINES[SQUARE_SIZE + column]);
        }

        addBoardCell("Σ", "sum");

        setText("main-diagonal", getSumLabel(LINES[6]));
        setText("secondary-diagonal", getSumLabel(LINES[7]));
    }

    function renderSolutions(solutions, selectFirst = true) {
    solutionsGallery.replaceChildren();

    if (selectFirst) {
        updateSymmetries(solutions);
    }

        solutions.forEach((square, index) => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "solution-card";
            button.textContent = "Soluția " + (index + 1);
            button.setAttribute("aria-pressed", "false");
            button.disabled = !selectFirst;

            const miniGrid = document.createElement("span");
            miniGrid.className = "mini-grid";

            for (const number of square) {
                const cell = document.createElement("span");

                cell.textContent = number;
                miniGrid.appendChild(cell);
            }

            button.appendChild(miniGrid);

            button.addEventListener("click", () => {
                renderSquare(square);

                for (const card of solutionsGallery.children) {
                    card.classList.remove("selected");
                    card.setAttribute("aria-pressed", "false");
                }

                button.classList.add("selected");
                button.setAttribute("aria-pressed", "true");
            });

            solutionsGallery.appendChild(button);
        });

        if (selectFirst && solutions.length > 0) {
            solutionsGallery.firstElementChild.click();
        }
    }

    function updateStatistics(result) {
        setText("attempts",
            numberFormat.format(result.attempts));

        setText("configurations",
            numberFormat.format(result.completeConfigurations));

        setText("rejected",
            numberFormat.format(result.rejectedPlacements || 0));

        setText("solution-count",
            result.solutions.length);
    }

    function pauseSimulation() {
        clearInterval(timer);
        timer = null;

        playButton.textContent = simulation
            ? "Continuă"
            : "Pornește simularea";

        stepButton.disabled = false;
    }

    function cancelSimulation() {
        simulation = null;
        pauseSimulation();
    }

    function runAlgorithm() {
        cancelSimulation();

        const result = algorithmSelect.value === "backtracking"
            ? solveBacktracking()
            : solveBruteForce();

        updateStatistics(result);

        setText("execution-time",
            result.elapsedTimeMs.toFixed(2));

        renderSolutions(result.solutions);

        status.textContent =
            result.solutions.length + " soluții găsite.";
    }

    function resetInterface() {
        cancelSimulation();

        renderSquare(createEmptySquare());
        solutionsGallery.replaceChildren();
        updateSymmetries([]);

        const statisticIds = [
            "attempts",
            "configurations",
            "rejected",
            "solution-count",
            "execution-time"
        ];

        for (const id of statisticIds) {
            setText(id, "—");
        }

        status.textContent =
            "Alege un algoritm și generează soluțiile.";
    }

    // Display the most recent animated search step.
    function renderStep(step) {
        const classes = {
            place: "active",
            reject: "rejected",
            invalid: "rejected",
            remove: "removed"
        };

        const messages = {
            place: "Se încearcă o nouă plasare.",
            reject: "Constrângere încălcată. Ramura este respinsă.",
            invalid: "Configurație completă invalidă.",
            remove: "Revenire: ultima plasare este anulată.",
            solution: "Soluție validă găsită."
        };

        renderSquare(
            step.square,
            step.position,
            classes[step.type] || ""
        );

        updateStatistics(step);

        if (solutionsGallery.children.length !== step.solutions.length) {
            renderSolutions(step.solutions, false);
        }

        status.textContent = messages[step.type];
    }

    function finishSimulation(result) {
        cancelSimulation();

        updateStatistics(result);
        renderSolutions(result.solutions);

        status.textContent =
            "Simulare finalizată: " + result.solutions.length +
            " soluții. Pentru timpul de calcul, folosește generarea fără animație.";
    }

    function beginSimulation() {
        resetInterface();

        simulation = generateSearchSteps(algorithmSelect.value);

        playButton.textContent = "Continuă";
    }

    function advanceSimulation(stepCount) {
        let step;

        for (let i = 0; i < stepCount; i++) {
            const next = simulation.next();

            if (next.done) {
                finishSimulation(next.value);
                return;
            }

            step = next.value;
        }

        renderStep(step);
    }

    playButton.addEventListener("click", () => {

        if (timer !== null) {
            pauseSimulation();

            status.textContent = "Simulare în pauză.";
            return;
        }

        if (!simulation) {
            beginSimulation();
        }

        playButton.textContent = "Pauză";
        stepButton.disabled = true;

        // Render a batch of steps every 100 milliseconds.
        timer = setInterval(() => {
        advanceSimulation(getSimulationSpeed());
        }, 100);

        advanceSimulation(1);
    });

    stepButton.addEventListener("click", () => {

        if (!simulation) {
            beginSimulation();
        }

        advanceSimulation(1);
    });

    document.getElementById("run-button")
        .addEventListener("click", runAlgorithm);

    document.getElementById("reset-button")
        .addEventListener("click", resetInterface);

   algorithmSelect.addEventListener("change", resetInterface);

    initializeComparisonInterface(() => {
    if (timer !== null) {
        pauseSimulation();

        status.textContent =
            "Simulare în pauză pentru comparație.";
    }
});

    resetInterface();
}

if (typeof document !== "undefined") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeInterface
    );
}


// Phase 6 - Rotations and reflections

// Rotate a square 90 degrees clockwise.
function rotateSquare(square) {
    const rotated = createEmptySquare();

    for (let row = 0; row < SQUARE_SIZE; row++) {

        for (let column = 0; column < SQUARE_SIZE; column++) {
            const oldIndex = row * SQUARE_SIZE + column;

            const newIndex =
                column * SQUARE_SIZE + (SQUARE_SIZE - 1 - row);

            rotated[newIndex] = square[oldIndex];
        }
    }

    return rotated;
}

// Reflect a square horizontally (left to right).
function reflectSquare(square) {
    const reflected = createEmptySquare();

    for (let row = 0; row < SQUARE_SIZE; row++) {

        for (let column = 0; column < SQUARE_SIZE; column++) {
            const oldIndex = row * SQUARE_SIZE + column;

            const newIndex =
                row * SQUARE_SIZE + (SQUARE_SIZE - 1 - column);

            reflected[newIndex] = square[oldIndex];
        }
    }

    return reflected;
}

// Generate four rotations of the original and of its reflection.
function generateSymmetries(square) {
    const transformations = [];

    for (const reflected of [false, true]) {
        let transformed = reflected
            ? reflectSquare(square)
            : square.slice();

        for (let rotation = 0; rotation < 4; rotation++) {
            transformations.push({
                square: transformed,
                rotation: rotation * 90,
                reflected
            });

            transformed = rotateSquare(transformed);
        }
    }

    return transformations;
}

// Check whether the transformations equal the search solutions.
function verifySymmetries(transformations, solutions) {
    const transformedKeys = new Set(
        transformations.map(item => item.square.join(","))
    );

    const solutionKeys = new Set(
        solutions.map(square => square.join(","))
    );

    const matchingCount = [...transformedKeys].filter(
        key => solutionKeys.has(key)
    ).length;

    return {
        distinctCount: transformedKeys.size,
        matchingCount,

        completeMatch: transformedKeys.size === 8 &&
                       solutionKeys.size === 8 &&
                       matchingCount === 8 &&
                       transformations.every(
                           item => isMagicSquare(item.square)
                       )
    };
}

// Connect the symmetry demonstration to the interface.

function initializeSymmetryInterface() {
    const baseSelect = document.getElementById("symmetry-base");
    const symmetryGrid = document.getElementById("symmetry-grid");
    const symmetryStatus = document.getElementById("symmetry-status");

    let discoveredSolutions = [];

    function renderSymmetries() {
        symmetryGrid.replaceChildren();

        const baseSquare =
            discoveredSolutions[Number(baseSelect.value)];

        if (!baseSquare) {
            return;
        }

        const transformations = generateSymmetries(baseSquare);

        const verification = verifySymmetries(
            transformations,
            discoveredSolutions
        );

        for (const item of transformations) {
            const card = document.createElement("article");
            card.className = "symmetry-card";

            const title = document.createElement("h3");

            if (item.reflected) {
                title.textContent = item.rotation === 0
                    ? "Oglindire stânga-dreapta"
                    : "Oglindire + rotație " + item.rotation + "°";
            } else {
                title.textContent = item.rotation === 0
                    ? "Soluția originală"
                    : "Rotație " + item.rotation + "°";
            }

            if (!item.reflected && item.rotation === 0) {
                card.classList.add("reference");
            }

            const miniGrid = document.createElement("div");
            miniGrid.className = "mini-grid";

            for (const number of item.square) {
                const cell = document.createElement("span");

                cell.textContent = number;
                miniGrid.appendChild(cell);
            }

            const matchIndex = discoveredSolutions.findIndex(
                square => square.join(",") === item.square.join(",")
            );

            const matchLabel = document.createElement("small");

            matchLabel.textContent = matchIndex >= 0
                ? "Corespunde soluției " + (matchIndex + 1)
                : "Nu apare în soluțiile generate";

            card.appendChild(title);
            card.appendChild(miniGrid);
            card.appendChild(matchLabel);

            symmetryGrid.appendChild(card);
        }

        symmetryStatus.textContent = verification.completeMatch
            ? "Verificat: toate cele 8 soluții sunt rotații și oglindiri ale soluției de bază."
            : verification.matchingCount +
              " transformări distincte coincid cu soluțiile generate.";
    }

    function updateSymmetries(solutions) {
        discoveredSolutions = solutions.map(
            square => square.slice()
        );

        baseSelect.replaceChildren();
        symmetryGrid.replaceChildren();

        baseSelect.disabled = discoveredSolutions.length === 0;

        if (discoveredSolutions.length === 0) {
            symmetryStatus.textContent =
                "Generează toate soluțiile pentru a verifica simetriile.";

            return;
        }

        discoveredSolutions.forEach((square, index) => {
            const option = document.createElement("option");

            option.value = String(index);
            option.textContent = "Soluția " + (index + 1);

            baseSelect.appendChild(option);
        });

        baseSelect.value = "0";

        renderSymmetries();
    }

    baseSelect.addEventListener("change", renderSymmetries);

    return updateSymmetries;
}

// Phase 7 - Performance comparison

async function compareAlgorithms(repetitions, onProgress) {
    const bruteForceResults = [];
    const backtrackingResults = [];

    for (let run = 0; run < repetitions; run++) {

        if (onProgress) {
            onProgress(run + 1, repetitions);
        }

        // Allow the interface to refresh between experiments.
        await new Promise(resolve => setTimeout(resolve, 20));

        // Alternate execution order to reduce order-related bias.
        if (run % 2 === 0) {
            bruteForceResults.push(solveBruteForce());
            backtrackingResults.push(solveBacktracking());
        } else {
            backtrackingResults.push(solveBacktracking());
            bruteForceResults.push(solveBruteForce());
        }
    }

    function summarize(results) {
        const times = results.map(
            result => result.elapsedTimeMs
        );

        const totalTime = times.reduce(
            (sum, time) => sum + time, 0
        );

        return {
            ...results[0],
            averageTimeMs: totalTime / results.length,
            minTimeMs: Math.min(...times),
            maxTimeMs: Math.max(...times)
        };
    }

    return {
        bruteForce: summarize(bruteForceResults),
        backtracking: summarize(backtrackingResults)
    };
}


function initializeComparisonInterface(onStart) {
    const repetitionsSelect =
        document.getElementById("comparison-repetitions");

    const compareButton =
        document.getElementById("compare-button");

    const comparisonStatus =
        document.getElementById("comparison-status");

    const resultsPanel =
        document.getElementById("comparison-results");

    const comparisonRows =
        document.getElementById("comparison-rows");

    const comparisonCharts =
        document.getElementById("comparison-charts");

    const comparisonSummary =
        document.getElementById("comparison-summary");

    const numberFormat = new Intl.NumberFormat("ro-RO");

    const decimalFormat = new Intl.NumberFormat("ro-RO", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    function addRow(label, bruteValue, backValue) {
        const row = document.createElement("tr");

        for (const [index, value] of
            [label, bruteValue, backValue].entries()) {

            const cell = document.createElement(
                index === 0 ? "th" : "td"
            );

            if (index === 0) {
                cell.scope = "row";
            }

            cell.textContent = value;
            row.appendChild(cell);
        }

        comparisonRows.appendChild(row);
    }

    function addChart(title, bruteValue, backValue, format) {
        const chart = document.createElement("section");
        chart.className = "comparison-chart";

        const heading = document.createElement("h3");
        heading.textContent = title;
        chart.appendChild(heading);

        const maximum = Math.max(bruteValue, backValue);

        const values = [
            {
                name: "Brute Force",
                value: bruteValue,
                className: ""
            },
            {
                name: "Backtracking",
                value: backValue,
                className: "backtracking"
            }
        ];

        for (const item of values) {
            const row = document.createElement("div");
            row.className = "bar-row";

            const label = document.createElement("div");
            label.className = "bar-label";

            const name = document.createElement("span");
            name.textContent = item.name;

            const value = document.createElement("strong");
            value.textContent = format(item.value);

            label.appendChild(name);
            label.appendChild(value);

            const track = document.createElement("div");
            track.className = "bar-track";

            const fill = document.createElement("div");
            fill.className = "bar-fill " + item.className;

            // Both algorithms share the same scale within each chart.
            fill.style.width = (
                maximum > 0
                    ? item.value / maximum * 100
                    : 0
            ) + "%";

            track.appendChild(fill);

            row.appendChild(label);
            row.appendChild(track);

            chart.appendChild(row);
        }

        comparisonCharts.appendChild(chart);
    }

    function renderComparison(result) {
        const brute = result.bruteForce;
        const back = result.backtracking;

        const number = value => numberFormat.format(value);
        const decimal = value => decimalFormat.format(value);

        comparisonRows.replaceChildren();
        comparisonCharts.replaceChildren();

        addRow(
            "Încercări",
            number(brute.attempts),
            number(back.attempts)
        );

        addRow(
            "Configurații la cazul de bază",
            number(brute.completeConfigurations),
            number(back.completeConfigurations)
        );

        addRow(
            "Plasări respinse anticipat",
            "0",
            number(back.rejectedPlacements)
        );

        addRow(
            "Soluții găsite",
            brute.solutions.length,
            back.solutions.length
        );

        addRow(
            "Timp mediu (ms)",
            decimal(brute.averageTimeMs),
            decimal(back.averageTimeMs)
        );

        addRow(
            "Timp minim (ms)",
            decimal(brute.minTimeMs),
            decimal(back.minTimeMs)
        );

        addRow(
            "Timp maxim (ms)",
            decimal(brute.maxTimeMs),
            decimal(back.maxTimeMs)
        );

        const reduction = (1 - back.attempts / brute.attempts) * 100;

        const timeRatio = back.averageTimeMs > 0
            ? decimal(brute.averageTimeMs / back.averageTimeMs) + "×"
            : "—";

        comparisonSummary.textContent =
            "Reducerea încercărilor: " + decimal(reduction) +
            "% · Raportul timpilor Brute Force / Backtracking: " +
            timeRatio;

        addChart(
            "Număr de încercări",
            brute.attempts,
            back.attempts,
            number
        );

        addChart(
            "Timp mediu (ms)",
            brute.averageTimeMs,
            back.averageTimeMs,
            decimal
        );

        resultsPanel.hidden = false;
    }

    compareButton.addEventListener("click", async () => {
        const repetitions = Number(repetitionsSelect.value);

        onStart();

        // Prevent other searches from running during the benchmark.
        const controls = [
            compareButton,
            repetitionsSelect,
            ...[
                "algorithm",
                "run-button",
                "reset-button",
                "play-button",
                "step-button",
                "simulation-speed"
            ].map(id => document.getElementById(id))
        ];

        const previousStates = controls.map(
            control => control.disabled
        );

        controls.forEach(
            control => control.disabled = true
        );

        resultsPanel.hidden = true;

        try {
            const result = await compareAlgorithms(
                repetitions,
                (run, total) => {
                    comparisonStatus.textContent =
                        "Se efectuează rularea " +
                        run + " din " + total + "...";
                }
            );

            renderComparison(result);

            comparisonStatus.textContent =
                "Comparație finalizată: " + repetitions +
                " rulări pentru fiecare algoritm.";

        } catch (error) {
            console.error(error);

            comparisonStatus.textContent =
                "Comparația nu a putut fi efectuată. Încearcă din nou.";

        } finally {
            controls.forEach((control, index) => {
                control.disabled = previousStates[index];
            });
        }
    });
}

// Appearance - Light and dark themes

function initializeTheme() {
    const themeButton = document.getElementById("theme-toggle");

    let theme = "light";

    // Local file permissions may prevent browser storage.
    try {
        if (localStorage.getItem("magicSquareTheme") === "dark") {
            theme = "dark";
        }
    } catch (error) {
        // The theme can still be changed during the current session.
    }

    function applyTheme() {
        document.documentElement.setAttribute(
            "data-theme",
            theme
        );

        themeButton.textContent = theme === "dark"
            ? "Temă"
            : "Temă";
    }

    themeButton.addEventListener("click", () => {

        theme = theme === "dark" ? "light" : "dark";

        applyTheme();

        try {
            localStorage.setItem("magicSquareTheme", theme);
        } catch (error) {
            // Keep the theme even if storage is unavailable.
        }
    });

    applyTheme();
}