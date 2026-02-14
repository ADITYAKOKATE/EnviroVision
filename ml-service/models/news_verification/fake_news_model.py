
class FakeNewsModel:
    def __init__(self):
        # In production: Load BERT/RoBERTa model fine-tuned on disaster tweets
        self.model_name = "EnviroBERT-FactCheck"

    def verify(self, title, content, source):
        """
        Verify news Article credibility.
        """
        # Simple heuristic for MVP scaffolding
        score = 70  # Base score
        
        # Penalize sensation
        sensation_keywords = ["shocking", "omg", "apocalypse", "end of world"]
        if any(k in title.lower() for k in sensation_keywords):
            score -= 30
            
        # Boost trusted sources
        trusted_sources = ["reuters", "nasa", "cpcb", "imd", "bbc", "official"]
        if any(s in source.lower() for s in trusted_sources):
            score += 20
            
        final_score = min(max(score, 10), 99)
        
        status = "Verified" if final_score > 80 else "Unverified"
        if final_score < 40:
            status = "Fake"
            
        return {
            "score": final_score,
            "status": status,
            "flags": ["Sensationalist Title"] if score < 50 else []
        }
