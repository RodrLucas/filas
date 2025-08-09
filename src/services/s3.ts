import fs from 'fs';
import path from 'path';

export interface SaveToS3Params {
  requirementId: string;
  filename: string;
  sourcePath: string;
}

export async function saveToS3({ requirementId, filename, sourcePath }: SaveToS3Params): Promise<string> {
  try {
    const s3BasePath = path.join(process.cwd(), 's3');
    const requirementPath = path.join(s3BasePath, requirementId);
    
    if (!fs.existsSync(s3BasePath)) {
      fs.mkdirSync(s3BasePath, { recursive: true });
    }
    
    if (!fs.existsSync(requirementPath)) {
      fs.mkdirSync(requirementPath, { recursive: true });
    }

    const destinationPath = path.join(requirementPath, filename);
    
    await fs.promises.copyFile(sourcePath, destinationPath);
    
    const relativePath = `./s3/${requirementId}/${filename}`;
    
    return relativePath;
    
  } catch (error) {
    console.error('Erro ao salvar no S3:', error);
    throw new Error(`Falha ao salvar arquivo: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
  }
}

export async function fileExistsInS3(filePath: string): Promise<boolean> {
  try {
    const fullPath = path.join(process.cwd(), filePath.replace('./s3/', 's3/'));
    await fs.promises.access(fullPath);
    return true;
  } catch {
    return false;
  }
}

export async function listRequirementFiles(requirementId: string): Promise<string[]> {
  try {
    const requirementPath = path.join(process.cwd(), 's3', requirementId);
    
    if (!fs.existsSync(requirementPath)) {
      return [];
    }
    
    const files = await fs.promises.readdir(requirementPath);
    return files.map(file => `./s3/${requirementId}/${file}`);
    
  } catch (error) {
    console.error('Erro ao listar arquivos:', error);
    return [];
  }
}

export async function getS3Stats(): Promise<{ totalFiles: number; totalSize: number }> {
  try {
    const s3Path = path.join(process.cwd(), 's3');
    
    if (!fs.existsSync(s3Path)) {
      return { totalFiles: 0, totalSize: 0 };
    }
    
    let totalFiles = 0;
    let totalSize = 0;
    
    async function countFiles(dir: string): Promise<void> {
      const items = await fs.promises.readdir(dir, { withFileTypes: true });
      
      for (const item of items) {
        const fullPath = path.join(dir, item.name);
        
        if (item.isDirectory()) {
          await countFiles(fullPath);
        } else {
          totalFiles++;
          const stats = await fs.promises.stat(fullPath);
          totalSize += stats.size;
        }
      }
    }
    
    await countFiles(s3Path);
    
    return { totalFiles, totalSize };
    
  } catch (error) {
    console.error('Erro ao obter estatísticas do S3:', error);
    return { totalFiles: 0, totalSize: 0 };
  }
}
