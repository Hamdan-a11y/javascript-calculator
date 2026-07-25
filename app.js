/**
 * AeroCalc — Modern Premium Calculator Logic
 * Implements expression parsing, safe evaluation, keyboard mapping,
 * localStorage calculation history, and interactive UI micro-animations.
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // State Variables
    // ==========================================================================
    let currentInput = '0';          // The number currently being entered
    let expressionAccumulator = [];   // Stores tokens of the expression (e.g. ['5', '+', '3'])
    let isResultDisplay = false;      // True if inputDisplay shows a calculation result
    let history = [];                 // Stores previous calculation logs

    // Limit on input digits
    const MAX_DIGITS = 15;

    // ==========================================================================
    // DOM Elements
    // ==========================================================================
    const expressionDisplay = document.getElementById('expression-display');
    const inputDisplay = document.getElementById('input-display');
    const previewDisplay = document.getElementById('preview-display');
    
    // Buttons
    const keys = document.querySelectorAll('.key');
    const historyToggleBtn = document.getElementById('history-toggle-btn');
    const historyCloseBtn = document.getElementById('history-close-btn');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const historyDrawer = document.getElementById('history-drawer');
    const historyList = document.getElementById('history-list');
    const historyEmpty = document.getElementById('history-empty');
    const toast = document.getElementById('calculator-toast');

    // ==========================================================================
    // Initialization
    // ==========================================================================
    loadHistoryFromStorage();
    updateDisplay();

    // Attach Event Listeners to Keypad
    keys.forEach(key => {
        key.addEventListener('click', handleKeyClick);
    });

    // Attach History Toggle Listeners
    historyToggleBtn.addEventListener('click', openHistory);
    historyCloseBtn.addEventListener('click', closeHistory);
    clearHistoryBtn.addEventListener('click', clearHistory);

    // Keyboard Event Listener
    document.addEventListener('keydown', handleKeyboardInput);

    // ==========================================================================
    // Core Calculator Logic / Input Routing
    // ==========================================================================
    function handleKeyClick(e) {
        createRipple(e);
        const target = e.currentTarget;
        
        if (target.dataset.number) {
            inputDigit(target.dataset.number);
        } else if (target.dataset.operator) {
            inputOperator(target.dataset.operator);
        } else if (target.dataset.action) {
            handleAction(target.dataset.action);
        }
        
        updateDisplay();
    }

    function inputDigit(digit) {
        // If displaying a calculated result, starting a new input clears the old one
        if (isResultDisplay) {
            currentInput = digit;
            isResultDisplay = false;
        } else {
            // Prevent length overflow
            if (currentInput.replace(/[^0-9]/g, '').length >= MAX_DIGITS) {
                showToast('Maximum digit limit reached');
                return;
            }

            if (currentInput === '0') {
                currentInput = digit;
            } else {
                currentInput += digit;
            }
        }
    }

    function inputOperator(operator) {
        // If currentInput is 'Error', don't allow operator operations
        if (currentInput === 'Error') return;

        // If user hits operator right after a result, we continue the equation using that result
        if (isResultDisplay) {
            isResultDisplay = false;
        }

        // If there's a current input, push it to expression accumulator
        if (currentInput !== '') {
            // Trim trailing decimal
            if (currentInput.endsWith('.')) {
                currentInput = currentInput.slice(0, -1);
            }
            expressionAccumulator.push(currentInput);
            currentInput = '';
        }

        // If accumulator is empty (e.g. typing operator first), start with '0'
        if (expressionAccumulator.length === 0) {
            expressionAccumulator.push('0');
        }

        // Check if the last token is an operator. If so, replace it with the new one
        const lastToken = expressionAccumulator[expressionAccumulator.length - 1];
        if (isOperator(lastToken)) {
            expressionAccumulator[expressionAccumulator.length - 1] = operator;
        } else {
            expressionAccumulator.push(operator);
        }
    }

    function handleAction(action) {
        switch (action) {
            case 'clear':
                clearAll();
                break;
            case 'backspace':
                performBackspace();
                break;
            case 'decimal':
                inputDecimal();
                break;
            case 'percent':
                applyPercent();
                break;
            case 'negate':
                toggleSign();
                break;
            case 'calculate':
                evaluateFinal();
                break;
        }
    }

    function isOperator(token) {
        return ['+', '-', '*', '/'].includes(token);
    }

    function clearAll() {
        currentInput = '0';
        expressionAccumulator = [];
        isResultDisplay = false;
        showToast('Screen cleared');
    }

    function performBackspace() {
        if (isResultDisplay) {
            expressionAccumulator = [];
            currentInput = '0';
            isResultDisplay = false;
        } else if (currentInput.length > 0) {
            currentInput = currentInput.slice(0, -1);
            if (currentInput === '' || currentInput === '-') {
                currentInput = '0';
            }
        }
    }

    function inputDecimal() {
        if (isResultDisplay) {
            currentInput = '0.';
            isResultDisplay = false;
            return;
        }

        if (!currentInput.includes('.')) {
            currentInput += '.';
        }
    }

    function applyPercent() {
        if (currentInput === 'Error' || currentInput === '') return;
        
        // Simple percentage division (e.g. 50% => 0.5)
        const val = parseFloat(currentInput);
        if (!isNaN(val)) {
            currentInput = cleanPrecision(val / 100).toString();
            isResultDisplay = false;
        }
    }

    function toggleSign() {
        if (currentInput === 'Error' || currentInput === '') return;
        
        if (currentInput.startsWith('-')) {
            currentInput = currentInput.slice(1);
        } else if (currentInput !== '0') {
            currentInput = '-' + currentInput;
        }
        isResultDisplay = false;
    }

    // ==========================================================================
    // Calculation & Safe Evaluation Engines
    // ==========================================================================
    
    /**
     * Creates a readable string representing the current complete expression
     */
    function getExpressionString(raw = false) {
        let terms = [...expressionAccumulator];
        if (currentInput !== '') {
            terms.push(currentInput);
        }
        
        // If last element is an operator and we are doing final eval, strip it for evaluation
        if (!raw && terms.length > 0 && isOperator(terms[terms.length - 1])) {
            terms.pop();
        }

        if (raw) {
            return terms.join(' ');
        }

        // Make math symbols pretty for UI display
        return terms.map(term => {
            if (term === '/') return '÷';
            if (term === '*') return '×';
            if (term === '-') return '−';
            return formatNumber(term);
        }).join(' ');
    }

    /**
     * Real-time intermediate result preview calculator
     */
    function getPreviewResult() {
        if (expressionAccumulator.length < 2) return '';
        
        let terms = [...expressionAccumulator];
        if (currentInput !== '') {
            terms.push(currentInput);
        }
        
        // If it ends with an operator, evaluate expression up to that operator
        if (isOperator(terms[terms.length - 1])) {
            terms.pop();
        }

        if (terms.length < 3) return '';

        try {
            const rawEval = evaluateExpressionArray(terms);
            if (isNaN(rawEval) || !isFinite(rawEval)) return '';
            return '= ' + formatNumber(rawEval.toString());
        } catch {
            return '';
        }
    }

    /**
     * Compute final evaluation, save to history, update displays
     */
    function evaluateFinal() {
        if (expressionAccumulator.length === 0 && !isResultDisplay) return;

        let terms = [...expressionAccumulator];
        if (currentInput !== '') {
            terms.push(currentInput);
        }

        // If the expression ends with an operator, evaluate what's before it
        if (terms.length > 0 && isOperator(terms[terms.length - 1])) {
            terms.pop();
        }

        if (terms.length === 0) return;

        const rawExpression = getExpressionString(true);
        const formattedExpression = getExpressionString(false);

        try {
            const resultValue = evaluateExpressionArray(terms);
            
            if (isNaN(resultValue) || !isFinite(resultValue)) {
                currentInput = 'Error';
                showToast('Math Error: Division by Zero?');
            } else {
                currentInput = cleanPrecision(resultValue).toString();
                // Add to computation history
                saveHistoryItem(formattedExpression, formatNumber(currentInput));
            }
        } catch (err) {
            currentInput = 'Error';
            showToast('Calculation Error');
        }

        expressionAccumulator = [];
        isResultDisplay = true;
    }

    /**
     * Evaluates math operation array maintaining proper order of operations (MDAS)
     * Safe alternate to using JavaScript eval()
     */
    function evaluateExpressionArray(expressionArray) {
        let tokens = [...expressionArray];

        // 1. Resolve Multiplication and Division first (Left to Right)
        let i = 0;
        while (i < tokens.length) {
            if (tokens[i] === '*' || tokens[i] === '/') {
                const operator = tokens[i];
                const left = parseFloat(tokens[i - 1]);
                const right = parseFloat(tokens[i + 1]);
                
                if (isNaN(left) || isNaN(right)) throw new Error("Parsing error");
                
                let intermediate = 0;
                if (operator === '*') {
                    intermediate = left * right;
                } else {
                    if (right === 0) return Infinity; // Divide by zero handles gracefully
                    intermediate = left / right;
                }
                
                // Replace 3 tokens (left, operator, right) with the single computed value
                tokens.splice(i - 1, 3, intermediate.toString());
                i--; // Adjust index since we shortened the array
            } else {
                i++;
            }
        }

        // 2. Resolve Addition and Subtraction (Left to Right)
        i = 0;
        while (i < tokens.length) {
            if (tokens[i] === '+' || tokens[i] === '-') {
                const operator = tokens[i];
                const left = parseFloat(tokens[i - 1]);
                const right = parseFloat(tokens[i + 1]);
                
                if (isNaN(left) || isNaN(right)) throw new Error("Parsing error");
                
                let intermediate = 0;
                if (operator === '+') {
                    intermediate = left + right;
                } else {
                    intermediate = left - right;
                }
                
                tokens.splice(i - 1, 3, intermediate.toString());
                i--;
            } else {
                i++;
            }
        }

        if (tokens.length !== 1) throw new Error("Invalid equation formulation");
        return parseFloat(tokens[0]);
    }

    /**
     * Solves JavaScript floating point precision issues (e.g. 0.1 + 0.2 = 0.30000000000000004)
     */
    function cleanPrecision(num) {
        return parseFloat(num.toFixed(12));
    }

    // ==========================================================================
    // UI Formatters & Display Updates
    // ==========================================================================
    
    /**
     * Formats raw numeric strings into locale-friendly commas format (e.g. 1500000.5 => 1,500,000.5)
     */
    function formatNumber(numStr) {
        if (numStr === 'Error' || numStr === '' || isNaN(numStr)) return numStr;

        // Split integer and decimal parts to keep the typed decimal dot/decimals untouched
        const parts = numStr.split('.');
        let integerPart = parts[0];
        const hasDecimal = parts.length > 1;
        const decimalPart = hasDecimal ? parts[1] : '';

        // Formatter for integer part
        const formatter = new Intl.NumberFormat('en-US', {
            maximumFractionDigits: 0
        });
        
        const parsedInt = parseFloat(integerPart);
        if (isNaN(parsedInt)) {
            return numStr; // e.g. leading signs like '-' might need standard return
        }

        // Format integer part and preserve sign if it is '-0'
        let formattedInt = formatter.format(parsedInt);
        if (integerPart.startsWith('-') && !formattedInt.startsWith('-')) {
            formattedInt = '-' + formattedInt;
        }

        return hasDecimal ? `${formattedInt}.${decimalPart}` : formattedInt;
    }

    /**
     * Updates screen display nodes, adjusts scale for long inputs
     */
    function updateDisplay() {
        // Adjust screen text contents
        expressionDisplay.textContent = getExpressionString(false);
        
        let displayVal = currentInput;
        if (displayVal === '') {
            // Show intermediate value or blank
            displayVal = '0';
        }
        
        inputDisplay.textContent = formatNumber(displayVal);

        // Adjust font sizes for long content to prevent clipping
        const textLength = inputDisplay.textContent.length;
        inputDisplay.classList.remove('long-input', 'very-long-input');
        if (textLength > 12) {
            inputDisplay.classList.add('very-long-input');
        } else if (textLength > 8) {
            inputDisplay.classList.add('long-input');
        }

        // Live preview display updates
        const preview = getPreviewResult();
        if (preview) {
            previewDisplay.textContent = preview;
            previewDisplay.classList.add('visible');
        } else {
            previewDisplay.classList.remove('visible');
            // Delayed fade out clean
            setTimeout(() => {
                if (!previewDisplay.classList.contains('visible')) {
                    previewDisplay.textContent = '';
                }
            }, 150);
        }
    }

    // ==========================================================================
    // History Panel Drawer Operations
    // ==========================================================================
    function openHistory() {
        historyDrawer.classList.add('open');
        historyDrawer.setAttribute('aria-hidden', 'false');
        renderHistoryList();
    }

    function closeHistory() {
        historyDrawer.classList.remove('open');
        historyDrawer.setAttribute('aria-hidden', 'true');
    }

    function renderHistoryList() {
        // Clear history element list
        historyList.innerHTML = '';

        if (history.length === 0) {
            historyList.appendChild(historyEmpty);
            clearHistoryBtn.disabled = true;
            return;
        }

        clearHistoryBtn.disabled = false;
        
        // Populate items in reverse order (newest first)
        history.slice().reverse().forEach((item, index) => {
            const histItem = document.createElement('div');
            histItem.className = 'history-item';
            histItem.tabIndex = 0; // Focusable for keyboard
            
            // Re-map the true index
            const origIndex = history.length - 1 - index;
            histItem.dataset.index = origIndex;

            histItem.innerHTML = `
                <span class="hist-expr">${item.expression}</span>
                <span class="hist-res">${item.result}</span>
            `;

            // Load expression back into calculator on click
            histItem.addEventListener('click', () => {
                restoreHistoryItem(origIndex);
            });

            histItem.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    restoreHistoryItem(origIndex);
                }
            });

            historyList.appendChild(histItem);
        });
    }

    function saveHistoryItem(expr, res) {
        history.push({ expression: expr, result: res });
        
        // Cap history size to 30 items
        if (history.length > 30) {
            history.shift();
        }

        localStorage.setItem('calculator_history', JSON.stringify(history));
    }

    function restoreHistoryItem(index) {
        const item = history[index];
        if (!item) return;

        // Strip formatting commas for loading back as raw input
        const rawRes = item.result.replace(/,/g, '');
        currentInput = rawRes;
        expressionAccumulator = [];
        isResultDisplay = true;

        updateDisplay();
        closeHistory();
        showToast('History restored');
    }

    function clearHistory() {
        history = [];
        localStorage.removeItem('calculator_history');
        renderHistoryList();
        showToast('History cleared');
    }

    function loadHistoryFromStorage() {
        const stored = localStorage.getItem('calculator_history');
        if (stored) {
            try {
                history = JSON.parse(stored);
            } catch {
                history = [];
            }
        }
    }

    // ==========================================================================
    // Micro-interactions / Accessibility Toasts & Keyboard Support
    // ==========================================================================
    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
        
        // Auto-hide after 2 seconds
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2000);
    }

    function createRipple(event) {
        const button = event.currentTarget;
        const circle = document.createElement('span');
        const diameter = Math.max(button.clientWidth, button.clientHeight);
        const radius = diameter / 2;

        circle.style.width = circle.style.height = `${diameter}px`;
        circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
        circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
        circle.classList.add('ripple');

        const ripple = button.querySelector('.ripple');
        if (ripple) {
            ripple.remove();
        }
        
        button.appendChild(circle);
    }

    function handleKeyboardInput(e) {
        const key = e.key;

        // Number keys
        if (/[0-9]/.test(key)) {
            triggerKeyAnimation(document.getElementById(`key-${key}`));
            inputDigit(key);
        }
        // Decimal keys
        else if (key === '.' || key === ',') {
            triggerKeyAnimation(document.getElementById('key-decimal'));
            inputDecimal();
        }
        // Operators
        else if (key === '+') {
            triggerKeyAnimation(document.getElementById('key-add'));
            inputOperator('+');
        } else if (key === '-') {
            triggerKeyAnimation(document.getElementById('key-subtract'));
            inputOperator('-');
        } else if (key === '*') {
            triggerKeyAnimation(document.getElementById('key-multiply'));
            inputOperator('*');
        } else if (key === '/') {
            e.preventDefault(); // Prevent standard page search search shortcut
            triggerKeyAnimation(document.getElementById('key-divide'));
            inputOperator('/');
        }
        // Percentage
        else if (key === '%') {
            triggerKeyAnimation(document.getElementById('key-percent'));
            applyPercent();
        }
        // Equals / Calculate
        else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            triggerKeyAnimation(document.getElementById('key-equals'));
            evaluateFinal();
        }
        // Backspace
        else if (key === 'Backspace') {
            triggerKeyAnimation(document.getElementById('key-backspace'));
            performBackspace();
        }
        // Escape or Delete -> Clear
        else if (key === 'Escape' || key === 'Delete') {
            triggerKeyAnimation(document.getElementById('key-clear'));
            clearAll();
        }
        // Toggle history (h/H)
        else if (key.toLowerCase() === 'h') {
            if (historyDrawer.classList.contains('open')) {
                closeHistory();
            } else {
                openHistory();
            }
        }
        
        updateDisplay();
    }

    /**
     * Simulates button active click animation for visual feedback on keyboard press
     */
    function triggerKeyAnimation(button) {
        if (!button) return;
        button.classList.add('active-sim');
        button.style.transform = 'scale(0.95)';
        button.style.opacity = '0.8';
        
        setTimeout(() => {
            button.classList.remove('active-sim');
            button.style.transform = '';
            button.style.opacity = '';
        }, 100);
    }
});
