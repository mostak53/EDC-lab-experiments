# CSE 216 — 3D Virtual Electronics Lab

An interactive 3D Electronics Workbench built with **React**, **TypeScript**, **Three.js**, and **Tailwind CSS** for practicing, wiring, measuring, and troubleshooting circuits from the **CSE 216: Electronic Devices and Circuits** laboratory curriculum.

## Supported Experiments

- **Experiment 3:** Half-Wave Rectifier (with & without capacitor filter)
- **Experiment 4:** Full-Wave Bridge Rectifier (with capacitor filtering & ripple analysis)
- **Experiment 5:** Zener Diode Voltage Regulator & Breakdown Characteristics
- **Experiment 6:** Diode Clipper Circuits (Series & Parallel with variable DC bias)
- **Experiment 7:** Diode Clamper Circuits (Positive & Negative DC clamping)
- **Experiment 9:** NPN BJT (`C829`) Common-Emitter Input & Output Characteristics (with inline **IB / IC Ammeters**, **VCE Voltmeter**, and **2-Probe Digital Multimeter**)

## Key Features

- **Realistic 3D Breadboard & Trainer Deck:** Drag and drop resistors (EIA color-coded), ceramic & electrolytic capacitors, 1N4007 diodes, Zener diodes, LEDs, C829 NPN transistors, and breadboard-mounted digital ammeters/voltmeters onto a 400-tie-point solderless breadboard.
- **Interactive Measurement Tools:**
  - **Inline 3D Ammeters & Voltmeters:** Drag directly from the **Meters** tray onto the breadboard for live 3D LCD readouts (`µA`, `mA`, `V`).
  - **2-Probe Digital Multimeter (DMM):** Place 3D Red (`+`) and Black (`−`) probes on any breadboard hole or binding post (`DC V` and `AC Vrms`), or use quick-probe presets (`VBE`, `VCE`, `VBC`, `VR`, `VZ`).
- **Dual-Channel Oscilloscope & Function Generator:** Switch AC input between **Sinusoidal**, **Square**, and **Triangle** waves with adjustable amplitude (`Vpp`), frequency (`Hz`), and vertical scale (`V/div`).
- **Real-Time Nodal Nonlinear Circuit Solver:** Simulates diode conduction, Zener breakdown, capacitor charging/ripple, and BJT active/saturation/cutoff regions directly from your breadboard connections.
- **Practice & Fault Troubleshooting:** Start from an empty board, load reference wiring, inject realistic hardware faults (reversed polarity, open leads, floating nodes), and verify your fix.
- **Lab Data Logging & CSV Export:** Record measured rows directly into experiment data tables and export as `.csv` for lab reports.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `R` | Rotate selected or next placed component by 90° |
| `W` | Toggle Jumper Wire routing tool |
| `P` | Toggle 2-Probe Digital Multimeter tool |
| `Delete` / `Backspace` | Remove selected component or wire |
| `Esc` | Cancel placement / return to Select mode |

## Getting Started Locally

### Prerequisites
- [Node.js](https://nodejs.org/) v20.19+ or v22+ (v22 recommended)

### Installation & Development

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
npm run preview
```

## Deploying to GitHub Pages

This repository includes a ready-to-use GitHub Actions workflow at `.github/workflows/deploy.yml`.

1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` automatically runs `npm install && npm run build` on Node 22 and deploys the `dist/` bundle to your GitHub Pages URL.

## Project Structure

```text
├── .github/workflows/deploy.yml   # Automated GitHub Pages deployment
├── index.html                     # HTML entry point & fonts
├── src/
│   ├── App.tsx                    # Main lab state & tool orchestration
│   ├── components/
│   │   ├── BottomControlDock.tsx  # Build, supplies, fault & camera controls
│   │   ├── ComponentSidebar.tsx   # Scrollable drag-and-drop parts & meters tray
│   │   ├── LabDrawer.tsx          # Scope, DMM, manual, schematic & data table
│   │   ├── OscilloscopePanel.tsx  # Dual-trace scope & I-V curve plotter
│   │   └── SchematicDiagram.tsx   # SVG circuit schematics per experiment
│   ├── data/
│   │   ├── breadboardLayout.ts    # 400-hole breadboard & binding post coordinates
│   │   └── experiments.ts         # Experiment 3, 4, 5, 6, 7 & 9 specs & faults
│   ├── sim/
│   │   └── circuitSolver.ts       # Nodal nonlinear DC/transient circuit solver
│   ├── three/
│   │   ├── LabViewport3D.tsx      # Three.js WebGL workbench & raycasting
│   │   ├── componentModels.ts     # Procedural 3D parts, meters & DMM probes
│   │   └── proceduralTextures.ts  # Silkscreen, ESD mat & live instrument LCDs
│   └── types/lab.ts               # Core TypeScript domain types
├── LICENSE                        # MIT License
└── vite.config.ts                 # Vite configuration (GitHub Pages compatible)
```

## License

This project is licensed under the [MIT License](./LICENSE).
