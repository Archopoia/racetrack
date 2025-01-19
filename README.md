# Racetrack Backend

- [Initial Setup](#%20Initial%20Setup)
- [Optional Nodejs Process Manager](#%20Optional%20Nodejs%20Process%20Manager)
- [Git Workflow](#%20Git%20Workflow)

## Initial Setup

1. Clone the repository:
   ```bash
   git clone https://gitea.kood.tech/huguesdepingon/racetrack.git
   cd racetrack
   ```
2. Install dependencies:
   For Next.js Frontend:
   ```bash
   cd nextjs-front
   npm install
   ```
   For Node.js Backend:
   ```bash
   cd nodejs-back
   npm install
   ```
3. Create .env files:
   ```bash
   touch nextjs-front/.env
   touch nodejs-back/.env
   ```
4. Start the Node.js server:
   ```bash
   cd nodejs-back
   npm run dev
   ```
   Visit: http://localhost:3001
5. Start the Next.js server:
   ```bash
   cd nextjs-front
   npm run dev
   ```
   Visit: http://localhost:3000
   Example path: http://localhost:3000/icecream

## Optional Nodejs Process Manager

pm2 is a [process manager](https://pm2.keymetrics.io/) for Node.js that simplifies background running, logging, and monitoring.

1. Install pm2:
   ```bash
   npm install -g pm2
   ```
2. Start the app
   ```bash
   pm2 start index.js --name nodejs --watch
   ```
3. Save the "--name nodejs" locally, so you can do "pm2 start nodejs"
   ```bash
   pm2 save
   ```
4. Check Running Processes:
   ```bash
   pm2 list
   ```
5. Stop the App:
   ```bash
   pm2 stop nodejs
   ```
6. Restart the App:
   ```bash
   pm2 restart nodejs
   ```

## Git Workflow

### Working on a Branch

1. Clone the Repository:
   ```bash
   git clone <repository-url>
   cd racetrack
   ```
2. Pull the Latest Changes (optional):
   ```bash
   git pull origin main
   ```
3. Create a New Branch for Your Work:
   ```bash
   git checkout -b feature/task-name
   ```
4. Push Your Branch to Gitea:
   ```bash
   git add .
   git commit -m "note"
   git push origin feature/task-name
   ```

### Viewing and Switching Branches

1. View All Branches:
   ```bash
   git branch -a
   ```
2. Switch to Another Branch:
   ```bash
   git checkout feature/task-name
   ```
3. Pull Updates for a Branch:
   ```bash
   git pull origin feature/task-name
   ```

### Merging a Branch into main

1. Ensure Your Branch is Up-to-Date:
   ```bash
   git checkout feature/task-name
   git pull origin main
   ```
2. Resolve Conflicts (if any):
   Git will prompt you to resolve any merge conflicts. After resolving conflicts, add the changes:
   ```bash
   git add .
   git commit -m "fix: resolve merge conflicts"
   ```
3. Create a Pull Request (PR):
   ```bash
   git push origin feature/task-name
   ```
4. Open a pull request on Gitea to merge feature/task-name into main.

5. Pull the Updated main Locally:
   ```bash
   git checkout main
   git pull origin main
   ```
