# StageFold

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Plan a six-hour festival across three stages while keeping crews available, honoring performance windows and reducing competition for the same audience.

![StageFold timetable for nine acts with three stages, a 2750 seat score, a 230 point improvement and capacity warnings](./preview.png)

**Run** with Python 3.10+ in this folder.

```sh
python -m http.server 8053 --bind 127.0.0.1
```

Open [the planner](http://127.0.0.1:8053/). Serving the folder allows the browser to load the solver worker. Test with Node 20+ using `node --test test.cjs`.

## Try a what-if

The sample's greedy score is 2,520. Search reaches 2,750 across nine acts and flags 140 unserved seat requests. Click Solar Tide to lock its placement, change Main hall capacity to 600 and optimize again. Inspect the resulting shortages. Clear locks to replan freely. Download the run sheet as CSV. Undo edit restores the last solved inputs after an invalid or unsolved edit.

Each line uses seven comma-separated fields. For example, `Solar Tide,540,2,1,4,Blue,Electronic` means 540 expected attendees, two consecutive hours within slots 1 through 4 inclusive, crew Blue, genre Electronic. Slot 1 starts at 16:00. Names must be unique. Crew and genre comparisons ignore case. Names and tags allow simple ASCII labels without embedded commas. Editing acts clears locks because row indices change.

## Search design

The main thread handles rendering, editing and CSV serialization. A replaceable worker enumerates legal placements, prioritizes acts with few choices and builds a greedy incumbent. A branch-and-bound search rejects overlapping crews and double-booked stages. It scores the sum of min(demand, capacity) once per act, minus a configurable penalty for every overlapping same-genre pair. Each suffix bound sums independently best possible attendance, ignoring conflicts and penalties. This can only overestimate attainable score, so pruning is safe.

The space is exponential. Up to 16 acts are accepted and search stops at 80,000 visited states. A limited result is marked as best found. A budget exhaustion without a solution is distinct from proven infeasibility. Tests cover both hard conflicts and the score model. The app holds one plan in memory until reload. It assumes hourly boundaries, no setup buffers, fixed attendance and no walking time. Demand is a planning estimate, not a unique visitor count.

## Local walkthrough

![Animated walkthrough of StageFold showing performance timetable with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/StageFold.git
cd StageFold
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Crew and stage constraints"] --> B["Worker search"]
    B --> C["Performance timetable"]
```

