document.addEventListener('DOMContentLoaded', () => {
    // 获取画布和上下文
    const canvas = document.getElementById('game-board');
    const ctx = canvas.getContext('2d');
    
    // 获取按钮和分数元素
    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const restartBtn = document.getElementById('restart-btn');
    const scoreElement = document.getElementById('score');
    const speedSlider = document.getElementById('speed-slider');
    const speedValue = document.getElementById('speed-value');
    const scoresList = document.getElementById('scores-list');
    const clearHistoryBtn = document.getElementById('clear-history');
    const showHistoryBtn = document.getElementById('show-history');
    const closeHistoryBtn = document.getElementById('close-history');
    const historyPanel = document.getElementById('history-scores-panel');
    
    // 历史分数记录
    let historyScores = [];
    
    // 游戏配置
    const gridSize = 20; // 网格大小
    const tileCount = canvas.width / gridSize; // 网格数量
    
    // 游戏状态
    let gameRunning = false;
    let gamePaused = false;
    let gameOver = false;
    let score = 0;
    let speed = 7; // 初始速度
    
    // 蛇的初始位置和速度
    let snake = [
        { x: 5, y: 5 }
    ];
    let velocityX = 0;
    let velocityY = 0;
    
    // 食物位置
    let foodX;
    let foodY;
    
    // 上一次按键方向
    let lastDirection = '';
    
    // 游戏循环
    let gameInterval;
    
    // 初始化游戏
    function initGame() {
        snake = [{ x: 5, y: 5 }];
        velocityX = 0;
        velocityY = 0;
        lastDirection = '';
        score = 0;
        scoreElement.textContent = score;
        gameOver = false;
        generateFood();
        loadHistoryScores();
    }
    
    // 加载历史分数
    function loadHistoryScores() {
        const savedScores = localStorage.getItem('snakeHistoryScores');
        if (savedScores) {
            historyScores = JSON.parse(savedScores);
        } else {
            historyScores = [];
        }
        updateScoresList();
    }
    
    // 保存历史分数
    function saveHistoryScores() {
        localStorage.setItem('snakeHistoryScores', JSON.stringify(historyScores));
    }
    
    // 添加新分数到历史记录
    function addScoreToHistory(score) {
        const now = new Date();
        const scoreData = {
            score: score,
            speed: speed, // 添加当前游戏速度
            date: now.toLocaleDateString(),
            time: now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            timestamp: now.getTime()
        };
        
        historyScores.push(scoreData);
        
        // 按时间从新到旧排序
        historyScores.sort((a, b) => b.timestamp - a.timestamp);
        
        // 只保留最近的10条记录
        if (historyScores.length > 10) {
            historyScores = historyScores.slice(0, 10);
        }
        
        saveHistoryScores();
        updateScoresList();
    }
    
    // 更新分数列表显示
    function updateScoresList() {
        scoresList.innerHTML = '';
        
        if (historyScores.length === 0) {
            const noScores = document.createElement('div');
            noScores.className = 'no-scores';
            noScores.textContent = '暂无历史记录';
            scoresList.appendChild(noScores);
            return;
        }
        
        // 找出最高分数
        const highestScore = Math.max(...historyScores.map(item => item.score));
        
        historyScores.forEach((scoreData, index) => {
            const scoreItem = document.createElement('div');
            scoreItem.className = 'score-item';
            if (scoreData.score === highestScore) {
                scoreItem.classList.add('high-score');
            }
            
            const dateSpan = document.createElement('span');
            dateSpan.className = 'date';
            dateSpan.textContent = `${scoreData.date} ${scoreData.time}`;
            
            const infoDiv = document.createElement('div');
            infoDiv.className = 'score-info';
            
            const valueSpan = document.createElement('span');
            valueSpan.className = 'value';
            valueSpan.textContent = scoreData.score;
            
            const speedSpan = document.createElement('span');
            speedSpan.className = 'speed';
            speedSpan.title = '游戏速度';
            speedSpan.textContent = `🚀 ${scoreData.speed || '未知'}`;
            
            infoDiv.appendChild(valueSpan);
            infoDiv.appendChild(speedSpan);
            
            scoreItem.appendChild(dateSpan);
            scoreItem.appendChild(infoDiv);
            scoresList.appendChild(scoreItem);
        });
    }
    
    // 生成食物
    function generateFood() {
        // 随机生成食物位置
        foodX = Math.floor(Math.random() * tileCount);
        foodY = Math.floor(Math.random() * tileCount);
        
        // 确保食物不会生成在蛇身上
        for (let i = 0; i < snake.length; i++) {
            if (snake[i].x === foodX && snake[i].y === foodY) {
                generateFood();
                return;
            }
        }
    }
    
    // 绘制网格线
    function drawGrid() {
        ctx.strokeStyle = '#555'; // 更改为更明显的颜色
        ctx.lineWidth = 1; // 增加线宽使网格线更明显
        
        // 绘制垂直线
        for (let i = 0; i <= tileCount; i++) {
            ctx.beginPath();
            ctx.moveTo(i * gridSize, 0);
            ctx.lineTo(i * gridSize, canvas.height);
            ctx.stroke();
        }
        
        // 绘制水平线
        for (let i = 0; i <= tileCount; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * gridSize);
            ctx.lineTo(canvas.width, i * gridSize);
            ctx.stroke();
        }
    }
    
    // 游戏主循环
    function gameLoop() {
        if (gameOver || gamePaused) return;
        
        // 清空画布
        ctx.fillStyle = '#1a1a1a'; // 与CSS中的背景色保持一致
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制网格线
        drawGrid();
        
        // 移动蛇
        moveSnake();
        
        // 检查碰撞
        if (checkCollision()) {
            gameOver = true;
            stopGame();
            showGameOver();
            return;
        }
        
        // 绘制蛇和食物
        drawSnake();
        drawFood();
    }
    
    // 移动蛇
    function moveSnake() {
        // 创建新的蛇头
        const head = { x: snake[0].x + velocityX, y: snake[0].y + velocityY };
        
        // 将新蛇头添加到蛇身前面
        snake.unshift(head);
        
        // 检查是否吃到食物
        if (head.x === foodX && head.y === foodY) {
            // 增加分数
            score += 10;
            scoreElement.textContent = score;
            
            // 每100分增加速度
            if (score % 100 === 0 && score > 0) {
                speed += 1;
                // 更新速度滑块和显示值
                speedSlider.value = speed;
                speedValue.textContent = speed;
                // 更新游戏速度
                updateGameSpeed();
            }
            
            // 生成新的食物
            generateFood();
        } else {
            // 如果没有吃到食物，移除蛇尾
            snake.pop();
        }
    }
    
    // 检查碰撞
    function checkCollision() {
        const head = snake[0];
        
        // 检查是否撞墙
        if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
            return true;
        }
        
        // 检查是否撞到自己的身体
        for (let i = 1; i < snake.length; i++) {
            if (head.x === snake[i].x && head.y === snake[i].y) {
                return true;
            }
        }
        
        return false;
    }
    
    // 绘制蛇
    function drawSnake() {
        snake.forEach((segment, index) => {
            // 蛇头和蛇身使用不同颜色
            if (index === 0) {
                ctx.fillStyle = '#4CAF50'; // 蛇头颜色
            } else {
                ctx.fillStyle = '#8BC34A'; // 蛇身颜色
            }
            
            ctx.fillRect(segment.x * gridSize, segment.y * gridSize, gridSize - 1, gridSize - 1);
            
            // 添加蛇眼睛（只在蛇头上）
            if (index === 0) {
                ctx.fillStyle = 'white';
                
                // 根据移动方向绘制眼睛
                const eyeSize = gridSize / 5;
                const eyeOffset = gridSize / 3;
                
                if (velocityX === 1) { // 向右
                    ctx.fillRect((segment.x * gridSize) + gridSize - eyeOffset, (segment.y * gridSize) + eyeOffset, eyeSize, eyeSize);
                    ctx.fillRect((segment.x * gridSize) + gridSize - eyeOffset, (segment.y * gridSize) + gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
                } else if (velocityX === -1) { // 向左
                    ctx.fillRect((segment.x * gridSize) + eyeOffset - eyeSize, (segment.y * gridSize) + eyeOffset, eyeSize, eyeSize);
                    ctx.fillRect((segment.x * gridSize) + eyeOffset - eyeSize, (segment.y * gridSize) + gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
                } else if (velocityY === -1) { // 向上
                    ctx.fillRect((segment.x * gridSize) + eyeOffset, (segment.y * gridSize) + eyeOffset - eyeSize, eyeSize, eyeSize);
                    ctx.fillRect((segment.x * gridSize) + gridSize - eyeOffset - eyeSize, (segment.y * gridSize) + eyeOffset - eyeSize, eyeSize, eyeSize);
                } else if (velocityY === 1) { // 向下
                    ctx.fillRect((segment.x * gridSize) + eyeOffset, (segment.y * gridSize) + gridSize - eyeOffset, eyeSize, eyeSize);
                    ctx.fillRect((segment.x * gridSize) + gridSize - eyeOffset - eyeSize, (segment.y * gridSize) + gridSize - eyeOffset, eyeSize, eyeSize);
                } else { // 默认（游戏开始前）
                    ctx.fillRect((segment.x * gridSize) + gridSize - eyeOffset, (segment.y * gridSize) + eyeOffset, eyeSize, eyeSize);
                    ctx.fillRect((segment.x * gridSize) + gridSize - eyeOffset, (segment.y * gridSize) + gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
                }
            }
        });
    }
    
    // 绘制食物
    function drawFood() {
        ctx.fillStyle = '#FF5722';
        ctx.beginPath();
        const radius = gridSize / 2;
        const centerX = foodX * gridSize + radius;
        const centerY = foodY * gridSize + radius;
        ctx.arc(centerX, centerY, radius - 1, 0, Math.PI * 2);
        ctx.fill();
        
        // 添加高光效果
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(centerX - radius / 3, centerY - radius / 3, radius / 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 显示游戏结束
    function showGameOver() {
        // 记录分数到历史记录
        if (score > 0) {
            addScoreToHistory(score);
        }
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.font = '30px Arial';
        ctx.fillStyle = 'white';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束!', canvas.width / 2, canvas.height / 2 - 30);
        
        ctx.font = '20px Arial';
        ctx.fillText(`最终分数: ${score}`, canvas.width / 2, canvas.height / 2 + 10);
        
        ctx.font = '16px Arial';
        ctx.fillText('按"重新开始"按钮再玩一次', canvas.width / 2, canvas.height / 2 + 50);
    }
    
    // 更新游戏速度
    function updateGameSpeed() {
        if (gameRunning && !gamePaused) {
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, 1000 / speed);
        }
    }
    
    // 开始游戏
    function startGame() {
        if (!gameRunning && !gamePaused) {
            initGame();
            gameRunning = true;
            gameInterval = setInterval(gameLoop, 1000 / speed);
            startBtn.textContent = '继续游戏';
        } else if (gamePaused) {
            gamePaused = false;
            gameInterval = setInterval(gameLoop, 1000 / speed);
        }
    }
    
    // 暂停游戏
    function pauseGame() {
        if (gameRunning && !gamePaused && !gameOver) {
            clearInterval(gameInterval);
            gamePaused = true;
            
            // 显示暂停信息
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.font = '30px Arial';
            ctx.fillStyle = 'white';
            ctx.textAlign = 'center';
            ctx.fillText('游戏暂停', canvas.width / 2, canvas.height / 2);
        }
    }
    
    // 停止游戏
    function stopGame() {
        clearInterval(gameInterval);
        gameRunning = false;
        startBtn.textContent = '开始游戏';
    }
    
    // 重新开始游戏
    function restartGame() {
        stopGame();
        initGame();
        startGame();
    }
    
    // 键盘控制
    function handleKeyDown(e) {
        // 如果游戏未运行或已结束，不处理按键
        if (!gameRunning || gameOver) return;
        
        // 阻止方向键的默认行为，防止页面滚动
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }
        
        // 根据按键改变蛇的方向
        switch (e.key) {
            case 'ArrowUp':
                // 防止直接反向移动
                if (lastDirection !== 'down') {
                    velocityX = 0;
                    velocityY = -1;
                    lastDirection = 'up';
                }
                break;
            case 'ArrowDown':
                if (lastDirection !== 'up') {
                    velocityX = 0;
                    velocityY = 1;
                    lastDirection = 'down';
                }
                break;
            case 'ArrowLeft':
                if (lastDirection !== 'right') {
                    velocityX = -1;
                    velocityY = 0;
                    lastDirection = 'left';
                }
                break;
            case 'ArrowRight':
                if (lastDirection !== 'left') {
                    velocityX = 1;
                    velocityY = 0;
                    lastDirection = 'right';
                }
                break;
            case ' ': // 空格键暂停/继续
                if (gamePaused) {
                    startGame();
                } else {
                    pauseGame();
                }
                break;
        }
    }
    
    // 添加事件监听器
    startBtn.addEventListener('click', startGame);
    pauseBtn.addEventListener('click', pauseGame);
    restartBtn.addEventListener('click', restartGame);
    document.addEventListener('keydown', handleKeyDown);
    
    // 速度滑块事件监听
    speedSlider.addEventListener('input', function() {
        speed = parseInt(this.value);
        speedValue.textContent = speed;
        updateGameSpeed();
    });
    
    // 历史分数面板事件
    showHistoryBtn.addEventListener('click', () => {
        historyPanel.style.display = 'block';
    });
    
    closeHistoryBtn.addEventListener('click', () => {
        historyPanel.style.display = 'none';
    });
    
    // 清空历史记录按钮事件
    clearHistoryBtn.addEventListener('click', function() {
        if (confirm('确定要清空所有历史记录吗？')) {
            historyScores = [];
            saveHistoryScores();
            updateScoresList();
        }
    });
    
    // 点击面板外部关闭面板
    document.addEventListener('click', (e) => {
        if (historyPanel.style.display === 'block' && 
            !historyPanel.contains(e.target) && 
            e.target !== showHistoryBtn) {
            historyPanel.style.display = 'none';
        }
    });
    
    // 初始加载历史分数
    loadHistoryScores();
    
    // 初始化游戏
    initGame();
    
    // 绘制初始画面
    drawSnake();
    drawFood();
    
    // 显示开始游戏提示
    ctx.font = '20px Arial';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.fillText('按"开始游戏"按钮开始', canvas.width / 2, canvas.height / 2);
});