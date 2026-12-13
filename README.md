# Learnwise

**A personalized semester planner and adaptive practice app for students.**

[Open Learnwise](https://learnwise-study-planner.vercel.app) · [Privacy](https://learnwise-study-planner.vercel.app/privacy.html) · [Student terms](https://learnwise-study-planner.vercel.app/terms.html)

Learnwise brings a student's class timetable, Google Classroom materials, independent courses and revision history into one dashboard. This Introduction to AI project explores how a small model can adjust practice as a student answers questions.

## Screenshots

These screenshots show the live interface with fictional courses and tasks. Google services were simulated for the screenshots. New accounts start with an empty workspace.

### Dashboard

Check in for the next study session, open course files or add a task to a free period. Use **Play tour** to explore the dashboard and practice tools. The tour adapts to the material available in your account.

![Learnwise dashboard with a microprocessors task, Monday's free period and selected courses](docs/screenshots/dashboard.webp)

### Weekly planner

Choose a day to see classes and free periods. Set study hours, upload a timetable or schedule a task around a class.

![Weekly planner showing the selected day and schedule](docs/screenshots/planner.webp)

### Practice library

Choose a subject or an independent skill. Use unit notes to create flashcards, quizzes and 50- or 100-mark papers.

![Practice library with subjects, Verilog and available practice modes](docs/screenshots/practice.webp)

### Flashcards

Think of the missing term, then flip the card to check your answer against the source. You can flag a card to study again.

![Microprocessors flashcard with a fill-in-the-blank question](docs/screenshots/quiz.webp)

## Navigation and motion

- Use **Ctrl + K** or **⌘ + K** to search subjects, study units, tasks and pages.
- Open **Files** beside a course to review materials and schedule an assignment.
- The wave button turns motion on or off. Learnwise respects your device’s reduced-motion setting on startup.
- In the tour, use the arrows to switch scenes or **Esc** to return to the dashboard. The tour skips flashcards when there are no usable notes.

## Advantages for students

| Student need | How Learnwise helps |
| --- | --- |
| Make use of gaps between classes | See individual free periods and the next class. Assign work directly to a time slot. |
| Balance coursework and personal goals | Choose which Classroom subjects to manage and add independent skills such as Verilog. |
| Keep track of commitments | Check in, mark work complete or remove a task. Review previous weeks and plan a new week on Monday. |
| Revise from familiar material | Turn readable unit PDFs or pasted notes into questions with source references. |
| Focus on mistakes | Retry missed questions, use flashcards and adjust hints as practice history grows. |
| Prepare for longer exams | Build 50-mark or 100-mark practice papers from the selected subject's material. |
| Keep work separate | Save planner data in the signed-in user's Google Drive app data folder. |

## Try a study session

1. Sign in with Google, connect Classroom and select your courses.
2. Upload a timetable. Check the recognized periods and correct any mistakes before saving.
3. Suppose Monday's first period is empty from 9:00 to 9:50 and the next class starts at 10:00. Select the free period and schedule a revision task. The ten-minute break stays separate.
4. Open the subject, add a unit PDF or notes, then start a quiz. Review the source for any answer you missed.
5. Mark the task complete and check the weekly dashboard.

## How personalization works

The browser runs **online logistic regression** in `model.js`. Before each scored attempt it estimates the probability of a correct response using difficulty, topic accuracy, recent results, experience, overall accuracy and a bias term. It then updates the weights using the observed result. Adaptive practice uses these estimates to select a level of support. Scheduling and question generation use separate rules.

### Reproducible experiment

Run `npm run experiment` to compare the model with a running accuracy baseline. The simulation uses seed 735 and 100 synthetic learners per scenario, each with 150 attempts. A lower mean Brier score indicates better probability predictions.

| Simulated conditions | Learnwise | Baseline |
| --- | ---: | ---: |
| Constant success probability | 0.2470 | **0.2340** |
| Performance varies by topic and difficulty | **0.2036** | 0.2430 |

The model helped when topic and difficulty carried useful information. The simpler baseline performed better when every question had the same success probability. These simulations measure prediction error. Real student learning outcomes remain untested.

## Practice paper formats

| Total | 2-mark questions | 5-mark questions | 10-mark questions | Minimum distinct passages |
| --- | ---: | ---: | ---: | ---: |
| 50 | 5 | 4 | 2 | 11 |
| 100 | 10 | 6 | 5 | 21 |

Provide at least four distinct concepts and enough usable text for the selected paper. The generator uses templates and extracted text. Check questions against the original notes. These papers are revision aids and cannot predict university exams. Image-only PDFs may require pasted text. Timetable recognition uses Tesseract.js and works best with the supported eight-period grid.

## Run locally

Use Node.js 24, npm and Python 3. The frontend uses HTML, CSS and browser JavaScript. PDF.js reads documents. Google Identity Services handles sign-in.

```sh
git clone https://github.com/Anish22-vs/PERSONALIZED-LEARNING-.git
cd PERSONALIZED-LEARNING-
npm install
npm test
npm run experiment
```

For Google sign-in, enable the Google Classroom API and Google Drive API in your own Google Cloud project. Configure the OAuth audience and create a **Web application** client. Register `http://localhost:8000` as an authorized JavaScript origin. Add test users if your OAuth project is in testing.

Set the public web client ID before building. In PowerShell use

```powershell
$env:GOOGLE_CLIENT_ID = "YOUR_WEB_CLIENT_ID.apps.googleusercontent.com"
```

In Bash or zsh use

```sh
export GOOGLE_CLIENT_ID="YOUR_WEB_CLIENT_ID.apps.googleusercontent.com"
```

Then run

```sh
npm run build
python -m http.server 8000 --directory public
```

Open [localhost on port 8000](http://localhost:8000). Use `python3` if required. The build works without a client ID, but Google sign-in requires one.

For Vercel, set `GOOGLE_CLIENT_ID` in the project environment, authorize your HTTPS origin in Google Cloud and redeploy. `vercel.json` sets the build command and output directory. Review the policy pages for your own deployment.

## Privacy and verification

- The public client ID is embedded at build time. Never put a client secret, access token or downloaded OAuth credentials in the frontend or repository.
- Classroom access is read-only. Private planner sync uses Drive app data. Reading linked PDFs can require an additional Drive read permission. School administrators can restrict access.
- `npm test` runs local tests for scheduling, practice, scoring, account changes and sync conflicts. Google services are mocked. Before inviting students, test with two separate accounts and verify that their files and tasks stay separate.
- The build copies root HTML, JavaScript and CSS files into the public site. Keep private material outside the project directory.

## Code guide

| Files | Responsibility |
| --- | --- |
| `index.html`, `app.js`, `workspace.js`, `edition.js`, `motion.js`, `icons.js` and CSS | Interface, navigation and visual presentation |
| `planner.js`, `schedule.js`, `campus.js` | Timetable, available periods and tasks |
| `google.js`, `config.js` | Google access and client configuration |
| `course.js`, `study.js`, `engine.js`, `model.js` | Course material, practice and prediction |
| `test.cjs`, `practice-test.cjs`, `isolation.cjs`, `experiment.cjs` | Regression tests and model evaluation |
| `build.cjs`, `vercel.json` | Static build and hosting settings |

Lucide icon attribution is included in `LUCIDE-LICENSE`. The build includes the PDF.js license with its assets.
