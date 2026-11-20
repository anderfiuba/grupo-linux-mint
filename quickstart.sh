#!/bin/bash
cd ~/Documents/FIUBA-2c-2026/desarrollo-software-camejo/tp/turnolab/ || exit
docker compose up -d
cd backend || exit
npm start &
cd ../frontend || exit
python3 -m http.server &
echo todo iniciado Cntrl + C para terminar
wait
