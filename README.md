# Dynamic Wumpus World Logic Agent (Web App)



A web-based Knowledge-Based Agent (KBA) that navigates a Wumpus World-style grid. The agent uses **Propositional Logic** to deduce safe cells and an automated **Resolution Refutation** engine to find contradictions in its Knowledge Base (KB) before making any move.



## 🛠 Features

- **Dynamic Grid Sizing:** Users can define custom dimensions (Rows x Columns) for the environment.

- **Dynamic Hazards:** Pits and a Wumpus are randomly placed at the start of every session.

- **Percept Generation:** Real-time feedback for 'Breeze' (near Pits) and 'Stench' (near Wumpus).

- **Inference Engine:** A logic-based system that converts percepts into **CNF (Conjunctive Normal Form)**.

- **Resolution Refutation:** Before moving to an unvisited cell, the agent ASKs the KB to prove the cell is safe.

- **Visual Metrics:** Real-time dashboard showing Inference Steps and active Percepts.



## 🧠 Logic & Algorithm

### 1. Knowledge Base (TELL)

The agent maintains a KB in CNF. When it receives a percept, it adds rules to the KB:

- No Breeze at (x,y) ⇒ No Pits in adjacent cells.

- Breeze at (x,y) ⇔ ($P_{adjacent1} \lor P_{adjacent2} \lor ...$)



### 2. Resolution Engine (ASK)

To ensure safety, the agent proves the negation of a hazard. To move to a cell $(i,j)$, it must prove:

- $\neg P_{i,j} \land \neg W_{i,j}$

The engine negates this query, adds it to the KB, and uses **Unit Resolution** to find an empty clause (contradiction).



## 💻 Tech Stack

- **Frontend:** Vanilla JavaScript, HTML5, CSS3

- **Deployment:** Vercel

- **Logic:** Propositional Logic / CNF



## 📂 Project Structure

- `index.html`: The UI structure and grid container.

- `style.css`: Styling for the grid, agent, and hazard visualization.

- `app.js`: Core logic, Environment generation, and Resolution Refutation engine.
