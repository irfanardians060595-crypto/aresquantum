# Ares Quantum — External Data Sources and License Notes

Ares Quantum links to external research software, datasets, and metadata services. It does not bundle external repositories or datasets.

## Live metadata services

- GitHub REST API: public repository metadata for the curated tracked quantum software sample. https://docs.github.com/en/rest
- Entangle Core: optional ecosystem analytics and collaboration graph. https://github.com/Angel-TFG-UCLM/Entangle-Core
- OpenAlex Works API: public scholarly-work metadata, queried for quantum computing, quantum error correction, and quantum machine learning. https://help.openalex.org/api/

OpenAlex describes its API as a public REST API that can be queried without a key to get started. The dashboard's publication results are keyword search samples, not comprehensive field totals.

## Linked quantum projects

- Qiskit: https://github.com/Qiskit/qiskit
- Cirq: https://github.com/quantumlib/Cirq
- PennyLane: https://github.com/PennyLaneAI/pennylane
- QuTiP: https://github.com/qutip/qutip
- Microsoft QDK: https://github.com/microsoft/qdk
- Amazon Braket SDK: https://github.com/amazon-braket/amazon-braket-sdk-python
- CUDA-Q: https://github.com/NVIDIA/cuda-quantum
- Mitiq: https://github.com/unitaryfund/mitiq
- Qiskit Aer: https://github.com/Qiskit/qiskit-aer
- qsim: https://github.com/quantumlib/qsim
- ReCirq: https://github.com/quantumlib/ReCirq
- Qiskit Machine Learning: https://github.com/Qiskit/qiskit-machine-learning
- Qiskit Nature: https://github.com/Qiskit/qiskit-nature
- Stim: https://github.com/quantumlib/Stim
- QOSF Awesome Quantum Software: https://github.com/qosf/awesome-quantum-software
- QSBench Core demo: https://github.com/QSBench/QSBench-Core-v1.0.0-demo
- QSimBench: https://github.com/GBisi/qsimbench
- liboqs (post-quantum cryptography): https://github.com/open-quantum-safe/liboqs

## Important reuse terms

- QSBench describes its dataset license as CC BY-NC 4.0 and its generator license as Apache 2.0. Non-commercial dataset restrictions matter; do not redistribute or use the dataset commercially without permission. See https://github.com/QSBench
- QSimBench repository declares AGPL-3.0. This dashboard links to it and does not copy its code. See https://github.com/GBisi/qsimbench
- QOSF's awesome-quantum-software index declares CC0-1.0. The dashboard only links to the index. See https://github.com/qosf/awesome-quantum-software
- All other upstream repositories retain their own licenses. Check each original repository before copying code or datasets.

## Metric scope

- GitHub stars, forks, language, license, and push timestamps are repository metadata from the tracked sample, not a full ecosystem census.
- Domain categories are keyword-based and multi-label, not a peer-reviewed taxonomy.
- OpenAlex publications are a limited result sample from three keyword searches. Citation count is descriptive metadata, not a ranking of research quality.
- Elysium metrics are independent chain RPC readings and do not imply quantum computation runs on Elysium.
