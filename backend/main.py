

from google.genai import types
import asyncio
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from dotenv import load_dotenv
from fastapi import UploadFile, File
import os

# Load environment variables from .env
load_dotenv()

# Get Gemini API key securely
api_key = os.getenv("GEMINI_API_KEY")

# Create Gemini client
client = genai.Client(api_key=api_key) if api_key else None

app = FastAPI()

# Allow React frontend to communicate with Python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "https://studymate-ai-liart.vercel.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to StudyMate AI Backend!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/ask")
def ask_question(question: str):

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    try:
        prompt = f"""
        You are StudyMate AI, a friendly and helpful study tutor.

        Explain concepts clearly and step by step.
        Use simple language and examples.
        Help students understand rather than just memorize.

        Student question: {question}
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return {
            "question": question,
            "answer": response.text
        }

    except Exception as error:
        print("Gemini API error:", error)

        raise HTTPException(
            status_code=502,
            detail="Sorry! Gemini could not generate an answer. Check the backend terminal."
        )
    
class MaterialQuestion(BaseModel):
    subject: str
    question: str
    material_text: str


@app.post("/ask-material")
def ask_material(data: MaterialQuestion):
    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if not data.material_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable document content provided."
        )

    try:
        prompt = f"""
        You are StudyMate AI, a friendly study tutor.

        Subject: {data.subject}

        Answer the student's question using the
        uploaded study material below.

        Explain in simple language with examples.
        If the answer is not available in the material,
        clearly tell the student.

        STUDY MATERIAL:
        {data.material_text[:30000]}

        STUDENT QUESTION:
        {data.question}
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return {
            "answer": response.text
        }

    except Exception as error:
        print("Material AI error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to answer from the study material."
        )
class MaterialSummary(BaseModel):
    subject: str
    material_text: str


@app.post("/summarize-material")
def summarize_material(data: MaterialSummary):

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if not data.material_text.strip():
        raise HTTPException(
            status_code=400,
            detail="No readable study material found."
        )

    try:
        prompt = f"""
        You are StudyMate AI, an expert study tutor.

        Subject: {data.subject}

        Create a clear, student-friendly summary
        of the following study material.

        Organize your answer using these sections:

        1. Chapter Overview
        2. Important Concepts
        3. Key Definitions
        4. Important Points for Exams
        5. Quick Revision Notes

        Instructions:
        - Use simple English.
        - Use proper Markdown headings.
        - Highlight important keywords in bold.
        - Use bullet points and numbered lists.
        - Include important information from the material.
        - Do not invent facts.
        - Make the summary useful for exam preparation.

        STUDY MATERIAL:
        {data.material_text[:30000]}
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return {
            "summary": response.text
        }

    except Exception as error:
        print("Summary AI error:", error)

        raise HTTPException(
            status_code=502,
            detail="Unable to generate the study summary."
        )
@app.post("/read-image")
async def read_image(file: UploadFile = File(...)):
    if client is None:
        raise HTTPException(status_code=500, detail="Gemini API key is not configured.")

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a valid image.")

    try:
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(status_code=400, detail="The image is empty.")

        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Image must be smaller than 10 MB.")

        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=file.content_type
        )

        response = await asyncio.to_thread(
            client.models.generate_content,
            model="gemini-3.5-flash-lite",
            contents=[
                "Read all visible text in this image. Preserve equations, headings and important points. If handwriting is unclear, mark it as unclear instead of guessing. Return clean, editable text using Markdown.",
                image_part
            ]
        )

        return {"extracted_text": response.text}

    except HTTPException:
        raise

    except Exception as error:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=502,
            detail=f"Image error: {str(error)}"
        )

class RevisionQuestionsRequest(BaseModel):
    subject: str
    notes: str
    count: int = 5


@app.post("/generate-questions")
async def generate_revision_questions(request: RevisionQuestionsRequest):
    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if not request.notes.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide notes."
        )

    try:
        prompt = f"""
        You are an expert college exam preparation tutor.

        Subject: {request.subject}

        Based only on these notes, generate {request.count} useful
        revision questions for a college student.

        Include a mixture of:
        1. Short-answer questions
        2. Conceptual questions
        3. Application-based questions

        Number each question clearly.
        Do not invent information that is not present in the notes.

        Notes:
        {request.notes}
        """

        response = await asyncio.to_thread(
            client.models.generate_content,
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return {
            "questions": response.text
        }

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Question generation failed: {str(error)}"
        )
