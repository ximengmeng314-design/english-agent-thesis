import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import random
import urllib3

# === 关键修复 1: 禁用安全警告，因为我们要忽略 SSL 验证 ===
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# === 关键修复 2: 强制不走系统代理 (VPN)，防止 SSL 报错 ===
proxies = {
    "http": None,
    "https": None,
}

# 读取你的单词列表
try:
    with open('words.txt', 'r', encoding='utf-8') as f:
        # 读取每一行，去除空格
        words = [line.strip() for line in f.readlines() if line.strip()]
except FileNotFoundError:
    print("❌ 错误：请先在同目录下创建 words.txt 文件，并填入单词！")
    exit()

results = []
print(f"开始抓取 {len(words)} 个单词的权威数据（切换至更稳定的：有道/柯林斯）...\n")

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
}

for i, word in enumerate(words):
    try:
        # === 关键修复 3: 切换到有道词典，必应反爬太严重了 ===
        url = f"http://dict.youdao.com/w/{word}/"
        
        # 发送请求：verify=False (忽略证书), proxies=proxies (不走代理)
        response = requests.get(url, headers=headers, verify=False, proxies=proxies, timeout=10)
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # === 1. 语法知识层 (Grammar) ===
        # 抓取音标
        phonetic = "暂无"
        phonetic_span = soup.find('span', class_='phonetic')
        if phonetic_span:
            phonetic = phonetic_span.text

        # 抓取词性 (pos) 和 释义 (meaning)
        # 有道的结构在 #phrsListTab 下
        pos = "暂无"
        meaning_cn = "暂无"
        
        container = soup.find('div', class_='trans-container')
        if container:
            ul = container.find('ul')
            if ul:
                li = ul.find('li')
                if li:
                    text = li.text.strip()
                    # 有道的数据通常是 "n. 苹果" 这种格式，尝试切割
                    if '.' in text:
                        parts = text.split('.', 1)
                        pos = parts[0] + '.'
                        meaning_cn = parts[1].strip()
                    else:
                        meaning_cn = text

        # === 2. 使用知识层 (Use/Pragmatic) ===
        # 抓取权威例句 (中英对照)
        example_en = "暂无"
        example_cn = "暂无"
        
        # 有道的例句在 #bilingual 里面
        bi_container = soup.find('div', id='bilingual')
        if bi_container:
            li = bi_container.find('li')
            if li:
                p_en = li.find('p')
                if p_en:
                    # 获取英文
                    example_en = p_en.text.strip()
                    # 获取中文 (通常在下一个 p 标签)
                    p_cn = p_en.find_next_sibling('p')
                    if p_cn:
                        example_cn = p_cn.text.strip()

        # 打印进度
        print(f"[{i+1}/{len(words)}] ✅ {word} -> {meaning_cn}")
        
        results.append({
            "word_id": i + 1,
            "word": word,
            "phonetic": phonetic,
            "pos": pos,
            "chinese": meaning_cn,
            "example_en": example_en,
            "example_cn": example_cn,
            "theme_id": "",     # 留空待填
            "memory_tip": "",   # 留空待填
            "tag": 1
        })

        # 休息一下，温柔一点
        time.sleep(random.uniform(0.5, 1.5))

    except Exception as e:
        print(f"❌ {word} 抓取失败: {e}")
        # 失败也存个空行，方便你手动补
        results.append({"word": word, "chinese": "需手动补充"})

# 保存为 CSV
df = pd.DataFrame(results)
df.to_csv('primary_school_vocab.csv', index=False, encoding='utf-8-sig')

print("\n🎉 抓取完成！数据已保存至 primary_school_vocab.csv")