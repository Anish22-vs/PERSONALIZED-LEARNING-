# Learnwise · Campus Edition

[Open Learnwise](https://learnwise-study-planner.vercel.app) · [Privacy](https://learnwise-study-planner.vercel.app/privacy.html) · [Student terms](https://learnwise-study-planner.vercel.app/terms.html)

Learnwise helps students decide what to study between classes. I built it for my Introduction to AI project to connect Google Classroom assignments and Drive PDFs with a weekly planner and adaptive practice.

**A 50-minute study session**  
Select a gap in your timetable, open the relevant unit PDF and start a short quiz. Check each answer against the source passage. Learnwise uses your previous attempts to adjust the hints and keeps missed concepts in a review list.

## Dashboard

![Learnwise dashboard showing a study task, the optional Academic Tracker, an upcoming exam and the weekly planner](docs/screenshots/dashboard.webp)

All screenshots use a fictional account with simulated Google services. New students choose their own subjects. Academic records start empty. The screenshot review below uses a synthetic course table.

## Campus tools

| Feature | What the student can do |
| --- | --- |
| My campus | Check the next class, record exam dates and holidays, and save faculty contacts and room availability. |
| Academic Tracker | Review attendance and grades from screenshots, import JSON or enter records manually. Estimate how future classes affect a personal attendance target. |
| Grades & targets | Track internal assessments separately from credit-weighted semester and cumulative GPA estimates. |
| Exam centre | Import selected PDFs, choose units, run a timed quiz or print a practice paper. |
| Ask Learnwise | Find a passage, check assignments, or review suggested study sessions before booking one. |
| Career and study groups | Track applications and milestones, plan meetings and share a copy of one project item. |
| Recharge | Start a focus timer or take a short break with a pattern game, reaction test or number puzzle. |

### Optional Academic Tracker

Sign in with Google and choose **Dashboard → Academic Tracker**. Create a semester, then choose **Import screenshot**. You can use Classroom, Drive and the planner without setting up the tracker.

![Academic Tracker before a student adds records](docs/screenshots/tracker.webp)

1. Choose attendance or grades and crop the screenshot to the relevant English course table.
2. For attendance, use course code, classes attended and total classes. For grades, use course code, credits and numeric points out of ten.
3. Check the extracted rows against the screenshot. Correct any errors, remove unwanted rows and confirm before saving.

![Review of two attendance rows extracted from a synthetic screenshot before saving](docs/screenshots/review.webp)

Tesseract.js processes the image in the browser. The screenshot stays on the device. Confirmed values are stored with the private Drive planner. Unusual layouts, extra columns and letter grades may require manual entry.

### Exam centre

![Selecting sample course PDFs, units, a quiz duration and a paper size](docs/screenshots/exam.webp)

### Study assistant

![The study assistant showing an upcoming assignment from a sample course](docs/screenshots/assistant.webp)

## Data sources and limits

- **Campus records.** Learnwise is independent of SRM AP. Eligible university Google accounts see an optional link to the official portal. Learnwise does not receive portal credentials or automatically retrieve academic records.
- **Attendance.** Calculations use raw counts and a personal target. Confirm eligibility and special allowances with the university. For JSON import, use an attendance array such as `[{"subject_code":"ECE303","subject_name":"Microprocessors","present":18,"classes_conducted":22}]`.
- **Study assistant.** Local keyword matching retrieves notes and planner entries. Optional explanations require an available on-device browser model. Verify generated material against the cited source.
- **Sharing.** An invitation link contains one item. Anyone with the link can read it. Recipients save independent copies. Feedback reports are downloaded locally and sent manually. The owner review screen is a demo for voluntarily imported reports.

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
| Prepare for longer exams | Build 10-, 25-, 50- or 100-mark practice papers from the selected subject's material. |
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
| 10 | 5 | 0 | 0 | 5 |
| 25 | 0 | 5 | 0 | 5 |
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
| `hub.js`, `university.js` | Semester tools, exams, study assistant, group invitations and breaks |
| `planner.js`, `schedule.js`, `campus.js` | Timetable, available periods and tasks |
| `google.js`, `config.js` | Google access and client configuration |
| `course.js`, `study.js`, `engine.js`, `model.js` | Course material, practice and prediction |
| `test.cjs`, `practice-test.cjs`, `isolation.cjs`, `entry-test.cjs`, `hub-test.cjs`, `experiment.cjs` | Regression tests and model evaluation |
| `build.cjs`, `copy-ocr.cjs`, `vercel.json` | Static build and hosting settings |

Lucide icon attribution is included in `LUCIDE-LICENSE`. The build includes the PDF.js license with its assets.
