// AI service for text-to-speech using OpenAI
export async function generateSpeech(text: string): Promise<string | null> {
  try {
    const response = await fetch('/api/ai/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        voice: 'alloy', // OpenAI voice - natural sounding
        model: 'tts-1'
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate speech');
    }

    // Get the audio blob and create URL
    const audioBlob = await response.blob();
    return URL.createObjectURL(audioBlob);
  } catch (error) {
    console.error('Speech generation failed:', error);
    return null;
  }
}