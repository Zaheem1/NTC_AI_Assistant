import asyncio
from app.core.settings import Settings
from app.services.llm_service import generate_answer_stream

async def main():
    settings = Settings()
    print("Ollama Base URL:", settings.ollama_base_url)
    print("Ollama Model:", settings.ollama_model)

    async for token in generate_answer_stream(
        question="what is vgg16",
        username="demo.user",
        department="IT",
        chunks=[],
        history=[],
    ):
        print(token, end="", flush=True)
    print()

if __name__ == "__main__":
    asyncio.run(main())
