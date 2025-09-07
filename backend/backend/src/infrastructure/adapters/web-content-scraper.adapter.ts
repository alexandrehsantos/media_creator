import { Injectable } from '@nestjs/common';

export interface ScrapedContent {
  url: string;
  title: string;
  content: string;
  excerpt: string;
  author?: string;
  publishedDate?: Date;
  license?: string;
}

@Injectable()
export class WebContentScraperAdapter {
  
  async scrapeUrl(url: string): Promise<ScrapedContent | null> {
    try {
      console.log(`🔍 Fazendo scraping de: ${url}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate, br',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        console.warn(`❌ Falha ao acessar ${url}: ${response.status}`);
        return null;
      }

      const html = await response.text();
      return this.parseHtmlContent(url, html);
      
    } catch (error) {
      console.error(`❌ Erro no scraping de ${url}:`, error);
      return null;
    }
  }

  async scrapeMultipleUrls(urls: string[]): Promise<ScrapedContent[]> {
    console.log(`🚀 Fazendo scraping de ${urls.length} URLs...`);
    
    const promises = urls.map(url => this.scrapeUrl(url));
    const results = await Promise.allSettled(promises);
    
    const scrapedContent = results
      .filter((result): result is PromiseFulfilledResult<ScrapedContent> => 
        result.status === 'fulfilled' && result.value !== null
      )
      .map(result => result.value);

    console.log(`✅ Scraping concluído: ${scrapedContent.length}/${urls.length} URLs processadas`);
    return scrapedContent;
  }

  private parseHtmlContent(url: string, html: string): ScrapedContent {
    // Extrai título
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? this.cleanText(titleMatch[1]) : 'Título não encontrado';

    // Extrai conteúdo principal - múltiplas estratégias
    let content = '';
    
    // Estratégia 1: Procura por elementos de artigo/conteúdo
    const articlePatterns = [
      /<article[^>]*>(.*?)<\/article>/gis,
      /<div[^>]*class="[^"]*content[^"]*"[^>]*>(.*?)<\/div>/gis,
      /<div[^>]*class="[^"]*post[^"]*"[^>]*>(.*?)<\/div>/gis,
      /<main[^>]*>(.*?)<\/main>/gis,
      /<div[^>]*class="[^"]*text[^"]*"[^>]*>(.*?)<\/div>/gis
    ];

    for (const pattern of articlePatterns) {
      const matches = html.match(pattern);
      if (matches && matches[0]) {
        content = matches[0];
        break;
      }
    }

    // Estratégia 2: Se não encontrou, pega todos os parágrafos
    if (!content) {
      const paragraphMatches = html.match(/<p[^>]*>.*?<\/p>/gis);
      if (paragraphMatches) {
        content = paragraphMatches.join(' ');
      }
    }

    // Limpa o HTML e pega texto puro
    const cleanContent = this.extractTextFromHtml(content || html);
    
    // Gera excerpt (primeiro parágrafo ou 200 caracteres)
    const excerpt = this.generateExcerpt(cleanContent);

    // Tenta extrair autor
    const author = this.extractAuthor(html);

    // Detecta licença
    const license = this.detectLicense(html, url);

    return {
      url,
      title,
      content: cleanContent,
      excerpt,
      author,
      license,
      publishedDate: new Date()
    };
  }

  private extractTextFromHtml(html: string): string {
    return html
      // Remove scripts e styles
      .replace(/<script[^>]*>.*?<\/script>/gis, '')
      .replace(/<style[^>]*>.*?<\/style>/gis, '')
      // Remove comentários HTML
      .replace(/<!--.*?-->/gis, '')
      // Remove tags HTML
      .replace(/<[^>]*>/g, ' ')
      // Decodifica entidades HTML
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      // Remove espaços excessivos
      .replace(/\s+/g, ' ')
      .trim();
  }

  private generateExcerpt(content: string, maxLength: number = 300): string {
    if (content.length <= maxLength) {
      return content;
    }

    // Pega até o próximo ponto final após maxLength
    const truncated = content.substring(0, maxLength);
    const lastSentenceEnd = truncated.lastIndexOf('.');
    
    if (lastSentenceEnd > maxLength * 0.7) {
      return truncated.substring(0, lastSentenceEnd + 1);
    }
    
    return truncated + '...';
  }

  private extractAuthor(html: string): string | undefined {
    // Procura por padrões comuns de autor
    const authorPatterns = [
      /<meta[^>]*name="author"[^>]*content="([^"]+)"/i,
      /<span[^>]*class="[^"]*author[^"]*"[^>]*>([^<]+)<\/span>/i,
      /<div[^>]*class="[^"]*author[^"]*"[^>]*>([^<]+)<\/div>/i,
      /Por:\s*([^<\n]+)/i,
      /Author:\s*([^<\n]+)/i
    ];

    for (const pattern of authorPatterns) {
      const match = html.match(pattern);
      if (match && match[1]) {
        return this.cleanText(match[1]);
      }
    }

    return undefined;
  }

  private detectLicense(html: string, url: string): string | undefined {
    const content = html.toLowerCase();

    // Detecta licenças Creative Commons
    if (content.includes('creative commons') || content.includes('cc by')) {
      if (content.includes('cc0') || content.includes('cc 0')) return 'CC0';
      if (content.includes('cc by-sa')) return 'CC BY-SA';
      if (content.includes('cc by')) return 'CC BY';
      return 'Creative Commons';
    }

    // Detecta domínio público
    if (content.includes('public domain') || content.includes('domínio público')) {
      return 'Public Domain';
    }

    // Sites conhecidos com licenças específicas
    if (url.includes('wikipedia.org')) return 'CC BY-SA';
    if (url.includes('bibliaonline.com.br')) return 'Public Domain';
    if (url.includes('biblegateway.com')) return 'Fair Use';

    return 'Fair Use';
  }

  private cleanText(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
  }
}