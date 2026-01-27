import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import random
import re

# 读取你现有的 CSV
input_file = 'primary_school_vocab.csv' 
output_file = 'vocab_final_real.csv' # 这是真正的最终版

try:
    df = pd.read_csv(input_file)
    print(f"📖 读取 {input_file}，准备去有道词典搬运真实的变形数据...")
except FileNotFoundError:
    print("❌ 找不到文件！")
    exit()

# 伪装头
headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
}

real_morphologies = []

print("🚀 开始抓取，这次只信字典，不信算法！")

for index, row in df.iterrows():
    word = str(row['word']).strip()
    
    # 默认空
    morph_text = ""
    
    try:
        url = f"http://dict.youdao.com/w/{word}/"
        # 既然是补录，我们稍微慢点，求稳
        response = requests.get(url, headers=headers, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # === 核心逻辑：寻找有道词典的“变形”栏 ===
        # 有道通常把变形放在 <p class="additional"> 标签里
        # 内容格式通常是: [ 复数 apples 过去式 appled ... ]
        
        additional = soup.find('p', class_='additional')
        if additional:
            # 获取文本，比如 "[复数: apples 过去式: appled]"
            text = additional.text.strip()
            # 去掉方括号和多余空格
            text = text.replace('[', '').replace(']', '').strip()
            # 整理一下格式，用分号隔开，看起来更像论文数据
            # 原文可能是 "复数 apples  过去式 appled" -> 变成 "复数: apples; 过去式: appled"
            # 简单的正则替换优化显示
            text = re.sub(r'\s+', ' ', text) # 把多个空格变一个
            morph_text = text
        
        print(f"[{index+1}/{len(df)}] {word} -> {morph_text}")

    except Exception as e:
        print(f"❌ {word} 抓取出错")
    
    real_morphologies.append(morph_text)
    
    # 随机休息，防止封IP
    time.sleep(random.uniform(0.5, 1.2))

# 保存
df['morphology'] = real_morphologies
df.to_csv(output_file, index=False, encoding='utf-8-sig')

print(f"\n🎉 抓取完毕！请查看: {output_file}")
print("这次的数据绝对是字典原装的。")