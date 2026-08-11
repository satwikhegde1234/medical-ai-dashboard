# Full-Stack Medical AI Dashboard

A runnable MERN + Python healthcare dashboard for:
- Secure medical image upload and management
- JWT authentication with role-based access (`admin`, `doctor`, `radiologist`)
- Python ML service for image anomaly detection
- React dashboard for diagnostics and reporting
- MongoDB persistence

## Architecture

React (Vite) -> Express/Node API -> MongoDB
                         |
                         -> Python Flask ML API

## Requirements

- Node.js 18+
- Python 3.10+
- MongoDB (local MongoDB is easiest; Atlas also works)

## 1. Start MongoDB

Local MongoDB:
```bash
mongod
```

Or create a MongoDB Atlas database and put the URI in `server/.env`.

## 2. Start the Python ML service

Windows:
```bash
cd python-ml
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

The ML API runs on `http://localhost:8000`.

## 3. Start the Node/Express API

Open another VS Code terminal:
```bash
cd server
npm install
copy .env.example .env
npm run dev
```

The API runs on `http://localhost:5000`.

## 4. Start the React frontend

Open another terminal:
```bash
cd client
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

## Demo login

After starting the Node server, create a demo account:
```bash
cd server
npm run seed
```

Login with:
- Email: `doctor@demo.com`
- Password: `Doctor@123`
- Role: doctor

A second account:
- Email: `admin@demo.com`
- Password: `Admin@123`
- Role: admin

## Notes

The Python service uses a lightweight computer-vision anomaly score so the project runs without downloading a large medical model. It is a software-project demonstration, **not a clinical diagnostic system**.

To connect a real trained model later, replace the scoring logic in `python-ml/app.py` with your PyTorch/TensorFlow inference code.
