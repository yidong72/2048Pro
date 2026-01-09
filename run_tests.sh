#!/bin/bash
export PATH="/opt/cursor-agent:$PATH"
cd /workspace/2048-pro
npm install
npm test -- --run
