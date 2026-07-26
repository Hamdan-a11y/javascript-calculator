/**
 * AeroCalc — Modern Premium Calculator Logic
 * Implements expression parsing, safe evaluation, keyboard mapping,
 * localStorage calculation history, and interactive UI micro-animations.
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // State Variables
    // ==========================================================================
    let currentInput = '0';          // The expression currently being edited or evaluated
    let isResultDisplay = false;      // True if inputDisplay shows a calculation result
    let history = [];                 // Stores previous calculation logs
    let angleMode = 'DEG';            // 'DEG' (degrees) or 'RAD' (radians)
    let lastAnswer = 0;               // Stores the result of the last successful evaluation (Ans)
    let isScientific = false;         // True if scientific mode is active
    
    // ==========================================================================
    // DOM Elements
    // ==========================================================================
    const container = document.getElementById('calculator-app');
    const expressionDisplay = document.getElementById('expression-display');
    const inputDisplay = document.getElementById('input-display');
    const previewDisplay = document.getElementById('preview-display');
    const angleModeBadge = document.getElementById('angle-mode-badge');
    
    // Buttons & Panels
    const keys = document.querySelectorAll('.key');
    const modeToggleBtn = document.getElementById('mode-toggle-btn');
    const historyToggleBtn = document.getElementById('history-toggle-btn');
    const historyCloseBtn = document.getElementById('history-close-btn');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const historyDrawer = document.getElementById('history-drawer');
    const historyList = document.getElementById('history-list');
    const historyEmpty = document.getElementById('history-empty');
    const toast = document.getElementById('calculator-toast');
    
    // Mobile Tabs
    const keypadTabs = document.getElementById('keypad-tabs');
    const tabBasic = document.getElementById('tab-basic');
    const tabScientific = document.getElementById('tab-scientific');

    // ==========================================================================
    // Initialization
    // ==========================================================================
    loadHistoryFromStorage();
    loadAngleMode();
    loadModeState();
    updateDisplay();

    // Attach Event Listeners to Keypad Buttons
    keys.forEach(key => {
        key.addEventListener('click', handleKeyClick);
    });

    // Attach Toggle Listeners
    modeToggleBtn.addEventListener('click', toggleScientificMode);
    historyToggleBtn.addEventListener('click', openHistory);
    historyCloseBtn.addEventListener('click', closeHistory);
    clearHistoryBtn.addEventListener('click', clearHistory);

    // Mobile Keypad Tab Listeners
    tabBasic.addEventListener('click', () => setMobileTab('basic'));
    tabScientific.addEventListener('click', () => setMobileTab('scientific'));

    // Keyboard Event Listener
    document.addEventListener('keydown', handleKeyboardInput);

    // ==========================================================================
    // Mode & Angle Toggle Logic
    // ==========================================================================
    function toggleScientificMode() {
        isScientific = !isScientific;
        localStorage.setItem('calculator_mode_scientific', isScientific.toString());
        updateModeUI();
    }

    function updateModeUI() {
        if (isScientific) {
            container.classList.add('scientific-mode');
            modeToggleBtn.classList.add('active');
            setMobileTab('basic'); // default mobile tab to basic
        } else {
            container.classList.remove('scientific-mode');
            modeToggleBtn.classList.remove('active');
            container.classList.remove('show-basic-tab', 'show-sci-tab');
        }
    }

    function loadModeState() {
        const stored = localStorage.getItem('calculator_mode_scientific');
        isScientific = stored === 'true';
        updateModeUI();
    }

    function toggleAngleMode() {
        angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
        localStorage.setItem('calculator_angle_mode', angleMode);
        updateAngleModeBadge();
        showToast(`Angle mode: ${angleMode === 'DEG' ? 'Degrees' : 'Radians'}`);
    }

    function updateAngleModeBadge() {
        const angleToggleBtn = document.getElementById('key-angle-toggle');
        if (angleModeBadge) angleModeBadge.textContent = angleMode;
        if (angleToggleBtn) angleToggleBtn.textContent = angleMode;
    }

    function loadAngleMode() {
        const stored = localStorage.getItem('calculator_angle_mode');
        if (stored === 'DEG' || stored === 'RAD') {
            angleMode = stored;
        } else {
            angleMode = 'DEG';
        }
        updateAngleModeBadge();
    }

    function setMobileTab(tab) {
        if (tab === 'basic') {
            container.classList.add('show-basic-tab');
            container.classList.remove('show-sci-tab');
            tabBasic.classList.add('active');
            tabScientific.classList.remove('active');
        } else {
            container.classList.add('show-sci-tab');
            container.classList.remove('show-basic-tab');
            tabScientific.classList.add('active');
            tabBasic.classList.remove('active');
        }
    }

    // ==========================================================================
    // Input Routing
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
        if (isResultDisplay) {
            currentInput = digit;
            isResultDisplay = false;
        } else {
            if (currentInput === '0') {
                currentInput = digit;
            } else {
                currentInput += digit;
            }
        }
    }

    function inputOperator(operator) {
        if (currentInput === 'Error') return;

        if (isResultDisplay) {
            currentInput = lastAnswer.toString() + operator;
            isResultDisplay = false;
            return;
        }

        if (currentInput === '0' && operator === '-') {
            currentInput = '-';
        } else {
            currentInput += operator;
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
                appendFunctionOrSymbol('%');
                break;
            case 'negate':
                toggleSign();
                break;
            case 'calculate':
                evaluateFinal();
                break;
            
            // Scientific Key Actions
            case 'angle-toggle':
                toggleAngleMode();
                break;
            case 'parenthesis-open':
                appendFunctionOrSymbol('(');
                break;
            case 'parenthesis-close':
                appendFunctionOrSymbol(')');
                break;
            case 'factorial':
                appendFunctionOrSymbol('!');
                break;
            case 'sin':
                appendFunctionOrSymbol('sin(');
                break;
            case 'cos':
                appendFunctionOrSymbol('cos(');
                break;
            case 'tan':
                appendFunctionOrSymbol('tan(');
                break;
            case 'asin':
                appendFunctionOrSymbol('asin(');
                break;
            case 'acos':
                appendFunctionOrSymbol('acos(');
                break;
            case 'atan':
                appendFunctionOrSymbol('atan(');
                break;
            case 'square':
                appendFunctionOrSymbol('^2');
                break;
            case 'ln':
                appendFunctionOrSymbol('ln(');
                break;
            case 'log':
                appendFunctionOrSymbol('log(');
                break;
            case 'pi':
                appendFunctionOrSymbol('π');
                break;
            case 'e':
                appendFunctionOrSymbol('e');
                break;
            case 'sqrt':
                appendFunctionOrSymbol('sqrt(');
                break;
            case 'reciprocal':
                appendFunctionOrSymbol('1/(');
                break;
            case 'exp':
                appendFunctionOrSymbol('e^(');
                break;
            case 'ans':
                appendFunctionOrSymbol('Ans');
                break;
        }
    }

    function appendFunctionOrSymbol(symbol) {
        if (isResultDisplay) {
            if (symbol === '%' || symbol === '!' || symbol.startsWith('^')) {
                currentInput = lastAnswer.toString() + symbol;
            } else {
                currentInput = symbol;
            }
            isResultDisplay = false;
        } else {
            if (currentInput === '0') {
                if (symbol === '(' || symbol === 'Ans' || symbol === 'π' || symbol === 'e' || symbol.includes('(')) {
                    currentInput = symbol;
                } else {
                    currentInput += symbol;
                }
            } else {
                currentInput += symbol;
            }
        }
    }

    function inputDecimal() {
        if (isResultDisplay) {
            currentInput = '0.';
            isResultDisplay = false;
            return;
        }

        const match = currentInput.match(/[0-9.]+$/);
        if (!match) {
            currentInput += '0.';
        } else if (!match[0].includes('.')) {
            currentInput += '.';
        }
    }

    function clearAll() {
        currentInput = '0';
        expressionDisplay.textContent = '';
        isResultDisplay = false;
        showToast('Cleared');
    }

    function performBackspace() {
        if (isResultDisplay) {
            currentInput = '0';
            isResultDisplay = false;
            return;
        }
        
        if (currentInput.length === 0 || currentInput === '0') return;
        
        const multiCharTokens = [
            'sin(', 'cos(', 'tan(', 
            'asin(', 'acos(', 'atan(', 
            'ln(', 'log(', 'sqrt(', 'Ans'
        ];
        
        for (const token of multiCharTokens) {
            if (currentInput.endsWith(token)) {
                currentInput = currentInput.slice(0, -token.length);
                if (currentInput === '') {
                    currentInput = '0';
                }
                return;
            }
        }
        
        currentInput = currentInput.slice(0, -1);
        if (currentInput === '' || currentInput === '-') {
            currentInput = '0';
        }
    }

    function toggleSign() {
        if (isResultDisplay) {
            if (currentInput !== '0' && currentInput !== 'Error') {
                if (currentInput.startsWith('-')) {
                    currentInput = currentInput.slice(1);
                } else {
                    currentInput = '-' + currentInput;
                }
                isResultDisplay = false;
            }
            return;
        }

        // Toggle trailing number/constant segment
        const match = currentInput.match(/([0-9.]+|(?:pi|π|e|Ans))$/);
        if (match) {
            const lastToken = match[1];
            const lastTokenIndex = currentInput.lastIndexOf(lastToken);
            const prefix = currentInput.slice(0, lastTokenIndex);
            
            if (prefix.endsWith('-')) {
                const beforeMinus = prefix.slice(0, -1).trim();
                if (beforeMinus === '' || ['+', '-', '*', '/', '^', '('].some(op => beforeMinus.endsWith(op))) {
                    currentInput = beforeMinus + lastToken;
                    return;
                }
            }
            currentInput = prefix + '-' + lastToken;
        } else {
            if (currentInput === '0') {
                currentInput = '-';
            } else {
                currentInput += '-';
            }
        }
    }

    // ==========================================================================
    // Parser Engine
    // ==========================================================================
    
    function factorial(n) {
        if (n < 0) return NaN;
        if (n === 0 || n === 1) return 1;
        if (!Number.isInteger(n)) return NaN;
        if (n > 170) return Infinity;
        let result = 1;
        for (let i = 2; i <= n; i++) {
            result *= i;
        }
        return result;
    }

    function tokenize(str) {
        const tokens = [];
        let i = 0;
        
        // Normalize characters
        str = str.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        
        while (i < str.length) {
            const char = str[i];
            
            if (/\s/.test(char)) {
                i++;
                continue;
            }
            
            if (/[0-9.]/.test(char)) {
                let numStr = '';
                while (i < str.length && /[0-9.]/.test(str[i])) {
                    numStr += str[i];
                    i++;
                }
                tokens.push({ type: 'NUMBER', value: parseFloat(numStr) });
                continue;
            }
            
            if (/[a-zA-Z\u03c0]/.test(char)) {
                let name = '';
                while (i < str.length && /[a-zA-Z\u03c00-9]/.test(str[i])) {
                    name += str[i];
                    i++;
                }
                
                if (name === 'π' || name === 'pi') {
                    tokens.push({ type: 'CONSTANT', value: Math.PI, name: 'π' });
                } else if (name === 'e') {
                    tokens.push({ type: 'CONSTANT', value: Math.E, name: 'e' });
                } else if (name === 'Ans' || name === 'ans') {
                    tokens.push({ type: 'ANS' });
                } else if (['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'ln', 'log', 'sqrt'].includes(name)) {
                    tokens.push({ type: 'FUNCTION', value: name });
                } else {
                    throw new Error('Unknown word: ' + name);
                }
                continue;
            }
            
            if (['+', '-', '*', '/', '^', '!', '(', ')', '%'].includes(char)) {
                tokens.push({ type: 'OPERATOR', value: char });
                i++;
                continue;
            }
            
            throw new Error('Invalid symbol: ' + char);
        }
        
        return tokens;
    }

    function insertImplicitMultiplication(tokens) {
        const result = [];
        for (let i = 0; i < tokens.length; i++) {
            const current = tokens[i];
            result.push(current);
            
            if (i + 1 < tokens.length) {
                const next = tokens[i + 1];
                
                const isCurrentValue = ['NUMBER', 'CONSTANT', 'ANS'].includes(current.type) || 
                                       (current.type === 'OPERATOR' && current.value === '!') ||
                                       (current.type === 'OPERATOR' && current.value === ')');
                
                const isNextValue = ['NUMBER', 'CONSTANT', 'ANS', 'FUNCTION'].includes(next.type) ||
                                    (next.type === 'OPERATOR' && next.value === '(');
                                    
                if (isCurrentValue && isNextValue) {
                    result.push({ type: 'OPERATOR', value: '*' });
                }
            }
        }
        return result;
    }

    function parseAndEvaluate(tokens, angleModeSetting, lastAnswerValue) {
        let index = 0;
        
        function peek() {
            return index < tokens.length ? tokens[index] : null;
        }
        
        function consume(expectedValue) {
            const token = peek();
            if (!token) throw new Error('End of expression');
            if (expectedValue !== undefined && token.value !== expectedValue) {
                throw new Error(`Expected ${expectedValue} but got ${token.value}`);
            }
            index++;
            return token;
        }
        
        function parseExpression() {
            return parseAdditive();
        }
        
        function parseAdditive() {
            let left = parseMultiplicative();
            while (true) {
                const token = peek();
                if (token && token.type === 'OPERATOR' && (token.value === '+' || token.value === '-')) {
                    consume();
                    const right = parseMultiplicative();
                    left = token.value === '+' ? left + right : left - right;
                } else {
                    break;
                }
            }
            return left;
        }
        
        function parseMultiplicative() {
            let left = parseExponential();
            while (true) {
                const token = peek();
                if (token && token.type === 'OPERATOR' && (token.value === '*' || token.value === '/')) {
                    consume();
                    const right = parseExponential();
                    if (token.value === '*') {
                        left = left * right;
                    } else {
                        if (right === 0) throw new Error('Divide by zero');
                        left = left / right;
                    }
                } else {
                    break;
                }
            }
            return left;
        }
        
        function parseExponential() {
            let left = parseUnary();
            const token = peek();
            if (token && token.type === 'OPERATOR' && token.value === '^') {
                consume();
                const right = parseExponential(); // Right-associative exponent recursion
                left = Math.pow(left, right);
            }
            return left;
        }
        
        function parseUnary() {
            const token = peek();
            if (token && token.type === 'OPERATOR' && token.value === '-') {
                consume();
                return -parseUnary();
            }
            if (token && token.type === 'OPERATOR' && token.value === '+') {
                consume();
                return parseUnary();
            }
            if (token && token.type === 'FUNCTION') {
                consume();
                const funcName = token.value;
                let arg;
                const nextToken = peek();
                if (nextToken && nextToken.type === 'OPERATOR' && nextToken.value === '(') {
                    consume('(');
                    arg = parseExpression();
                    consume(')');
                } else {
                    arg = parseUnary();
                }
                
                switch (funcName) {
                    case 'sin':
                        return Math.sin(angleModeSetting === 'DEG' ? (arg * Math.PI) / 180 : arg);
                    case 'cos':
                        return Math.cos(angleModeSetting === 'DEG' ? (arg * Math.PI) / 180 : arg);
                    case 'tan':
                        return Math.tan(angleModeSetting === 'DEG' ? (arg * Math.PI) / 180 : arg);
                    case 'asin':
                        const asinRad = Math.asin(arg);
                        return angleModeSetting === 'DEG' ? (asinRad * 180) / Math.PI : asinRad;
                    case 'acos':
                        const acosRad = Math.acos(arg);
                        return angleModeSetting === 'DEG' ? (acosRad * 180) / Math.PI : acosRad;
                    case 'atan':
                        const atanRad = Math.atan(arg);
                        return angleModeSetting === 'DEG' ? (atanRad * 180) / Math.PI : atanRad;
                    case 'ln':
                        if (arg <= 0) throw new Error('Ln domain error');
                        return Math.log(arg);
                    case 'log':
                        if (arg <= 0) throw new Error('Log domain error');
                        return Math.log10(arg);
                    case 'sqrt':
                        if (arg < 0) throw new Error('Sqrt domain error');
                        return Math.sqrt(arg);
                    default:
                        throw new Error('Unknown function: ' + funcName);
                }
            }
            return parseSuffix();
        }
        
        function parseSuffix() {
            let val = parsePrimary();
            while (true) {
                const token = peek();
                if (token && token.type === 'OPERATOR' && (token.value === '!' || token.value === '%')) {
                    consume();
                    if (token.value === '!') {
                        val = factorial(val);
                    } else if (token.value === '%') {
                        val = val / 100;
                    }
                    if (isNaN(val)) throw new Error('Math error');
                } else {
                    break;
                }
            }
            return val;
        }
        
        function parsePrimary() {
            const token = peek();
            if (!token) throw new Error('Missing primary');
            
            if (token.type === 'NUMBER' || token.type === 'CONSTANT') {
                consume();
                return token.value;
            }
            if (token.type === 'ANS') {
                consume();
                return lastAnswerValue;
            }
            if (token.type === 'OPERATOR' && token.value === '(') {
                consume('(');
                const val = parseExpression();
                consume(')');
                return val;
            }
            throw new Error('Unexpected primary token');
        }
        
        const result = parseExpression();
        if (index < tokens.length) throw new Error('Unexpected extra tokens');
        return result;
    }

    // ==========================================================================
    // Real-Time Preview
    // ==========================================================================
    function getPreviewResult() {
        if (!currentInput || currentInput === '0' || isResultDisplay || currentInput === 'Error') {
            return '';
        }
        
        // No preview if it's just a single numeric term
        if (/^-?[0-9.]+(?:pi|π|e|Ans)?$/.test(currentInput.trim())) {
            return '';
        }
        
        try {
            const tokens = tokenize(currentInput);
            if (tokens.length === 0) return '';
            
            // Auto-close parenthetical inputs for visual real-time assistance
            let openParens = 0;
            for (const token of tokens) {
                if (token.type === 'OPERATOR' && token.value === '(') openParens++;
                if (token.type === 'OPERATOR' && token.value === ')') openParens--;
            }
            
            const previewTokens = [...tokens];
            while (openParens > 0) {
                previewTokens.push({ type: 'OPERATOR', value: ')' });
                openParens--;
            }
            
            const finalTokens = insertImplicitMultiplication(previewTokens);
            const val = parseAndEvaluate(finalTokens, angleMode, lastAnswer);
            
            if (isNaN(val) || !isFinite(val)) return '';
            return '= ' + formatNumberString(cleanPrecision(val).toString());
        } catch {
            return '';
        }
    }

    function evaluateFinal() {
        if (currentInput === '' || currentInput === '0' || currentInput === 'Error') return;

        const rawExpression = currentInput;
        const formattedExpression = formatExpressionForUI(rawExpression);

        try {
            const tokens = tokenize(rawExpression);
            if (tokens.length === 0) return;
            
            let openParens = 0;
            for (const token of tokens) {
                if (token.type === 'OPERATOR' && token.value === '(') openParens++;
                if (token.type === 'OPERATOR' && token.value === ')') openParens--;
            }
            
            while (openParens > 0) {
                tokens.push({ type: 'OPERATOR', value: ')' });
                openParens--;
            }

            const finalTokens = insertImplicitMultiplication(tokens);
            const resultValue = parseAndEvaluate(finalTokens, angleMode, lastAnswer);
            
            if (isNaN(resultValue) || !isFinite(resultValue)) {
                currentInput = 'Error';
                showToast('Math Error');
            } else {
                const cleanedResult = cleanPrecision(resultValue);
                currentInput = cleanedResult.toString();
                lastAnswer = cleanedResult;
                saveHistoryItem(formattedExpression, formatNumberString(currentInput));
            }
        } catch (err) {
            currentInput = 'Error';
            showToast('Syntax Error');
        }

        expressionDisplay.textContent = formattedExpression + ' =';
        isResultDisplay = true;
    }

    function cleanPrecision(num) {
        return parseFloat(num.toFixed(12));
    }

    // ==========================================================================
    // UI Expression Formatter
    // ==========================================================================
    function formatExpressionForUI(rawExpr) {
        if (rawExpr === '0') return '0';
        if (rawExpr === 'Error') return 'Error';
        
        try {
            const tokens = [];
            let i = 0;
            
            while (i < rawExpr.length) {
                const char = rawExpr[i];
                
                if (/[0-9.]/.test(char)) {
                    let numStr = '';
                    while (i < rawExpr.length && /[0-9.]/.test(rawExpr[i])) {
                        numStr += rawExpr[i];
                        i++;
                    }
                    tokens.push({ type: 'NUMBER', value: numStr });
                    continue;
                }
                
                if (/[a-zA-Z\u03c0]/.test(char)) {
                    let name = '';
                    while (i < rawExpr.length && /[a-zA-Z\u03c00-9]/.test(rawExpr[i])) {
                        name += rawExpr[i];
                        i++;
                    }
                    tokens.push({ type: 'WORD', value: name });
                    continue;
                }
                
                if (['+', '-', '*', '/', '^', '!', '(', ')', '%'].includes(char)) {
                    tokens.push({ type: 'SYMBOL', value: char });
                    i++;
                    continue;
                }
                
                tokens.push({ type: 'UNKNOWN', value: char });
                i++;
            }
            
            let formatted = '';
            for (let j = 0; j < tokens.length; j++) {
                const token = tokens[j];
                const prev = j > 0 ? tokens[j - 1] : null;
                
                if (token.type === 'NUMBER') {
                    formatted += formatNumberString(token.value);
                } else if (token.type === 'SYMBOL') {
                    if (token.value === '*') {
                        formatted += ' × ';
                    } else if (token.value === '/') {
                        formatted += ' ÷ ';
                    } else if (token.value === '+') {
                        formatted += ' + ';
                    } else if (token.value === '-') {
                        const isUnary = !prev || 
                                        (prev.type === 'SYMBOL' && ['+', '-', '*', '/', '^', '('].includes(prev.value));
                        formatted += isUnary ? '−' : ' − ';
                    } else if (token.value === '^') {
                        formatted += '^';
                    } else {
                        formatted += token.value;
                    }
                } else if (token.type === 'WORD') {
                    if (token.value === 'sqrt') {
                        formatted += '√';
                    } else if (token.value === 'pi') {
                        formatted += 'π';
                    } else {
                        formatted += token.value;
                    }
                } else {
                    formatted += token.value;
                }
            }
            return formatted;
        } catch {
            return rawExpr.replace(/\*/g, ' × ')
                          .replace(/\//g, ' ÷ ')
                          .replace(/-/g, ' − ')
                          .replace(/sqrt/g, '√')
                          .replace(/pi/g, 'π');
        }
    }

    function formatNumberString(numStr) {
        if (!numStr || isNaN(numStr)) return numStr;
        
        const parts = numStr.split('.');
        const integerPart = parts[0];
        const hasDecimal = parts.length > 1;
        const decimalPart = hasDecimal ? parts[1] : '';
        
        const parsed = parseFloat(integerPart);
        if (isNaN(parsed)) return numStr;
        
        let formattedInt = new Intl.NumberFormat('en-US').format(parsed);
        if (integerPart.startsWith('-') && !formattedInt.startsWith('-')) {
            formattedInt = '-' + formattedInt;
        }
        
        return hasDecimal ? `${formattedInt}.${decimalPart}` : formattedInt;
    }

    function updateDisplay() {
        if (isResultDisplay) {
            inputDisplay.textContent = formatNumberString(currentInput);
        } else {
            inputDisplay.textContent = formatExpressionForUI(currentInput);
        }

        const textLength = inputDisplay.textContent.length;
        inputDisplay.classList.remove('long-input', 'very-long-input', 'ultra-long-input');
        if (textLength > 24) {
            inputDisplay.classList.add('ultra-long-input');
        } else if (textLength > 15) {
            inputDisplay.classList.add('very-long-input');
        } else if (textLength > 9) {
            inputDisplay.classList.add('long-input');
        }

        // Live preview updates
        const preview = getPreviewResult();
        if (preview) {
            previewDisplay.textContent = preview;
            previewDisplay.classList.add('visible');
        } else {
            previewDisplay.classList.remove('visible');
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
        historyList.innerHTML = '';

        if (history.length === 0) {
            historyList.appendChild(historyEmpty);
            clearHistoryBtn.disabled = true;
            return;
        }

        clearHistoryBtn.disabled = false;
        
        history.slice().reverse().forEach((item, index) => {
            const histItem = document.createElement('div');
            histItem.className = 'history-item';
            histItem.tabIndex = 0;
            
            const origIndex = history.length - 1 - index;
            histItem.dataset.index = origIndex;

            histItem.innerHTML = `
                <span class="hist-expr">${item.expression}</span>
                <span class="hist-res">${item.result}</span>
            `;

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

    // Fix clearHistoryBtn disabled state in saveHistoryItem
    function saveHistoryItem(expr, res) {
        history.push({ expression: expr, result: res });
        if (history.length > 30) {
            history.shift();
        }
        localStorage.setItem('calculator_history', JSON.stringify(history));
    }

    function restoreHistoryItem(index) {
        const item = history[index];
        if (!item) return;

        const rawRes = item.result.replace(/,/g, '');
        currentInput = rawRes;
        lastAnswer = parseFloat(rawRes) || 0;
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
                // Load last result as Last Answer if available
                if (history.length > 0) {
                    const lastResultStr = history[history.length - 1].result.replace(/,/g, '');
                    lastAnswer = parseFloat(lastResultStr) || 0;
                }
            } catch {
                history = [];
            }
        }
    }

    // ==========================================================================
    // Keyboard Support & Ripple FX
    // ==========================================================================
    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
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

        // Numbers
        if (/[0-9]/.test(key)) {
            triggerKeyAnimation(document.getElementById(`key-${key}`));
            inputDigit(key);
        }
        // Decimals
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
            e.preventDefault();
            triggerKeyAnimation(document.getElementById('key-divide'));
            inputOperator('/');
        }
        // Percentage
        else if (key === '%') {
            triggerKeyAnimation(document.getElementById('key-percent'));
            appendFunctionOrSymbol('%');
        }
        // Scientific Keyboard mappings
        else if (key === '(') {
            triggerKeyAnimation(document.getElementById('key-parenthesis-open'));
            appendFunctionOrSymbol('(');
        } else if (key === ')') {
            triggerKeyAnimation(document.getElementById('key-parenthesis-close'));
            appendFunctionOrSymbol(')');
        } else if (key === '^') {
            triggerKeyAnimation(document.getElementById('key-power'));
            inputOperator('^');
        } else if (key === '!') {
            triggerKeyAnimation(document.getElementById('key-factorial'));
            appendFunctionOrSymbol('!');
        } else if (key === 'p' || key === 'P') {
            triggerKeyAnimation(document.getElementById('key-pi'));
            appendFunctionOrSymbol('π');
        } else if (key === 'e') {
            if (!e.ctrlKey && !e.metaKey) {
                triggerKeyAnimation(document.getElementById('key-e'));
                appendFunctionOrSymbol('e');
            }
        }
        // Equals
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
        // Escape / Delete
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
