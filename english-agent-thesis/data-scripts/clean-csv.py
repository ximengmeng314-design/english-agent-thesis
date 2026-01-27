import pandas as pd
import os

# 定义要清洗的文件名
files = ['themes.csv', 'final_vocab.csv', 'custom_relations.csv']

print("🧹 开始清洗 CSV 文件头 (去除 BOM 字符)...")

for filename in files:
    if os.path.exists(filename):
        try:
            # 关键：使用 'utf-8-sig' 读取，它可以自动处理 BOM
            df = pd.read_csv(filename, encoding='utf-8-sig')
            
            # 生成新名字，比如 clean_themes.csv
            new_name = 'clean_' + filename
            
            # 关键：使用 'utf-8' 保存，绝对不带 BOM
            df.to_csv(new_name, index=False, encoding='utf-8')
            print(f"✅ 成功！已生成纯净版文件: {new_name}")
            
        except Exception as e:
            print(f"❌ 处理 {filename} 失败: {e}")
    else:
        print(f"⚠️ 没找到文件: {filename}")

print("\n🚀 请把生成的 clean_*.csv 三个文件放入 Neo4j 的 Import 文件夹！")